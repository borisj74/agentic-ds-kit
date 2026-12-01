#!/usr/bin/env node
// Drift check: repo tokens against the Paper design system file. Exits 1 on any mismatch.
//
//   npm run check:paper-tokens              live: reads Paper through its local MCP (needs the
//                                           Paper app running). Tokens by name and value, then
//                                           the Type specimen board's computed styles.
//   npm run check:paper-tokens -- --offline CI-safe: tokens.css against the committed snapshot,
//                                           so a token change that was never synced fails.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { connectPaper } from "./mcp-client.mjs";
import { ROOT, readManifest, readTokensCss } from "./manifest.mjs";
import { diffSpecimenNode, diffTokens, expectedTokens, formatDiff, typeSpecimen } from "./tokens-lib.mjs";

const offline = process.argv.includes("--offline");
const manifest = readManifest();
const css = readTokensCss(manifest);
const { tokens } = expectedTokens(css);
const knownGaps = manifest.tokens.knownGaps ?? [];
let failed = false;

function report(title, lines) {
  if (lines.length === 0) {
    console.log(`✓ ${title}`);
    return;
  }
  failed = true;
  console.log(`✗ ${title} (${lines.length})`);
  for (const line of lines) console.log(line);
}

function reportKnownGaps(diff) {
  for (const gap of knownGaps) {
    const hit = diff?.different.find((d) => d.name === gap.token);
    console.log(`! Known gap ${gap.token} = ${gap.value}${hit ? ` (paper ${hit.paper})` : ""}: ${gap.reason}`);
  }
}

if (offline) {
  const path = join(ROOT, manifest.tokens.snapshot);
  if (!existsSync(path)) {
    console.log(`✗ No snapshot at ${manifest.tokens.snapshot}. Run npm run sync:paper-tokens.`);
    process.exit(1);
  }
  const snapshot = JSON.parse(readFileSync(path, "utf8"));
  const diff = diffTokens(tokens, snapshot.tokens.map((t) => ({ ...t, value: t.alias ? `var(${t.alias})` : t.value })));
  report("tokens.css matches the Paper snapshot", formatDiff(diff, { knownGaps }).map((l) => l.replace("missing in Paper", "not synced to Paper").replace("in Paper only", "in snapshot only")));
  if (failed) console.log("Run the sync-tokens skill (npm run sync:paper-tokens) so Paper gets the change.");
  process.exit(failed ? 1 : 0);
}

const fileId = manifest.paper.designSystem.fileId;
const paper = await connectPaper();
try {
  const current = (await paper.call("get_tokens", { fileId })).tokens ?? [];
  const diff = diffTokens(tokens, current);
  report(`Paper tokens match the repo (${tokens.length} tokens)`, formatDiff(diff, { knownGaps }));
  reportKnownGaps(diff);

  const specimen = manifest.typeSpecimen;
  if (!specimen?.nodeId) {
    console.log(`! Type specimen board not drawn yet (design-files.json typeSpecimen.nodeId is empty).`);
  } else {
    const entries = typeSpecimen(css);
    const found = await paper.call("find_nodes", { fileId, nodeId: specimen.nodeId, textValue: "*" });
    const nodes = (found.nodes ?? found.results ?? found ?? []).filter((n) => n && n.name);
    const byName = new Map(nodes.map((n) => [n.name, n.id]));
    const lines = [];
    const ids = [];
    for (const entry of entries) {
      const id = byName.get(entry.node);
      if (!id) lines.push(`  − ${entry.node}: no text node with that name on the specimen board`);
      else ids.push([entry, id]);
    }
    const styles = ids.length ? await paper.call("get_computed_styles", { fileId, nodeIds: ids.map(([, id]) => id) }) : {};
    const styleMap = styles.styles ?? styles;
    const gapTokens = new Set(knownGaps.map((g) => String(g.value)));
    for (const [entry, id] of ids) {
      for (const line of diffSpecimenNode(entry, styleMap[id], current)) {
        // The known weight gap shows up here too; report it, don't fail on it.
        if (/fontWeight: repo (\S+)/.test(line) && gapTokens.has(line.match(/fontWeight: repo (\S+)/)[1])) console.log(`! Known gap:${line.trim()}`);
        else lines.push(line);
      }
    }
    report(`Type specimen matches the repo (${entries.length} styles)`, lines);
    const untracked = entries.filter((e) => e.missing.length);
    if (untracked.length) {
      console.log(`! No repo token for ${[...new Set(untracked.flatMap((e) => e.missing))].join(", ")} on ${untracked.length} styles (left unset in Paper): ${untracked.map((e) => e.node).join(", ")}`);
    }
  }
} finally {
  paper.close();
}
process.exit(failed ? 1 : 0);
