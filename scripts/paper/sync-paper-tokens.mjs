#!/usr/bin/env node
// Writes the repo's semantic tokens into the Paper design system file, then saves the snapshot.
//
//   npm run sync:paper-tokens              create missing tokens, update changed ones
//   npm run sync:paper-tokens -- --dry-run print what it would do, write nothing
//   npm run sync:paper-tokens -- --snapshot-only  only rewrite design/paper-tokens.snapshot.json
//
// Tokens that exist only in Paper are reported, never deleted: removing anything in Paper needs
// Boris's yes, then `--prune` deletes exactly the listed extras.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { connectPaper } from "./mcp-client.mjs";
import { ROOT, readManifest, readTokensCss } from "./manifest.mjs";
import { diffTokens, expectedTokens, formatDiff, writeValue } from "./tokens-lib.mjs";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const prune = args.has("--prune");

const manifest = readManifest();
const { tokens, excluded } = expectedTokens(readTokensCss(manifest));

function saveSnapshot() {
  const path = join(ROOT, manifest.tokens.snapshot);
  mkdirSync(dirname(path), { recursive: true });
  const body = {
    $comment: "Written by npm run sync:paper-tokens: the tokens last written to the Paper design system file. CI checks it against tokens.css (npm run check:paper-tokens -- --offline).",
    count: tokens.length,
    tokens,
    excluded,
  };
  writeFileSync(path, `${JSON.stringify(body, null, 2)}\n`);
  console.log(`Snapshot: ${manifest.tokens.snapshot} (${tokens.length} tokens, ${excluded.length} not synced)`);
}

if (args.has("--snapshot-only")) {
  saveSnapshot();
  process.exit(0);
}

const fileId = manifest.paper.designSystem.fileId;
const paper = await connectPaper();
try {
  const current = (await paper.call("get_tokens", { fileId })).tokens ?? [];
  const diff = diffTokens(tokens, current);
  const toCreate = diff.missing;
  const toUpdate = diff.different.map((d) => tokens.find((t) => t.name === d.name));
  const typeFix = diff.typeMismatch;

  console.log(`Paper "${manifest.paper.designSystem.name}": ${current.length} tokens. Repo: ${tokens.length}.`);
  console.log(`Create ${toCreate.length}, update ${toUpdate.length}, Paper-only ${diff.extra.length}, type mismatch ${typeFix.length}.`);
  if (dryRun) {
    for (const line of formatDiff(diff)) console.log(line);
    process.exit(0);
  }

  for (let i = 0; i < toCreate.length; i += 100) {
    const chunk = toCreate.slice(i, i + 100).map((t) => ({ type: t.type, name: t.name, value: writeValue(t) }));
    const result = await paper.call("create_tokens", { fileId, tokens: chunk });
    const errors = (Array.isArray(result) ? result : result.results ?? []).filter((r) => r.result === "error");
    for (const e of errors) console.error(`  create ${e.name}: ${e.message}`);
  }
  for (let i = 0; i < toUpdate.length; i += 100) {
    const chunk = toUpdate.slice(i, i + 100).map((t) => ({ name: t.name, value: writeValue(t) }));
    await paper.call("set_tokens", { fileId, tokens: chunk });
  }
  if (typeFix.length) {
    console.log("Type mismatches cannot be fixed by set_tokens; fix by hand in Paper or with --prune and a re-run:");
    for (const t of typeFix) console.log(`  ${t.name}: repo ${t.repo} · paper ${t.paper}`);
  }
  if (diff.extra.length) {
    if (prune) {
      await paper.call("set_tokens", { fileId, tokens: diff.extra.map((t) => ({ name: t.name, delete: true })) });
      console.log(`Deleted ${diff.extra.length} Paper-only tokens.`);
    } else {
      console.log("Paper-only tokens (not deleted; deleting needs Boris's yes, then --prune):");
      for (const t of diff.extra) console.log(`  ${t.name} = ${t.value}`);
    }
  }
  saveSnapshot();
  console.log("Next: npm run check:paper-tokens");
} finally {
  paper.close();
}
