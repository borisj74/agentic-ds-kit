#!/usr/bin/env node
// Board freshness check, CI-safe: no Paper calls.
//
// Each drawn component has an entry in design-files.json `boards` with the hash of what its
// boards were drawn from: its contract, its kit source folder, and lib/paper-boards.ts. When any
// of those change, the hash no longer matches and this exits 1 until the boards are redrawn and
// the entry is refreshed:
//
//   npm run check:paper-boards                 check every drawn component
//   npm run check:paper-boards -- --update button   record the current hash after redrawing
//                                              (also pass --boards <count>)
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, readManifest, writeManifest } from "./manifest.mjs";

const UI = join(ROOT, "packages", "kit", "ui");
const CONTRACTS = join(ROOT, "packages", "kit", "contracts");

function uiFolder(id) {
  const folder = readdirSync(UI).find((name) => name.toLowerCase() === id.toLowerCase());
  return folder ? join(UI, folder) : null;
}

function filesUnder(dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? filesUnder(path) : [path];
    });
}

/** The hash of everything a component's boards are drawn from. */
export function boardHash(id) {
  const hash = createHash("sha256");
  const contract = join(CONTRACTS, `${id}.json`);
  if (!existsSync(contract)) throw new Error(`No contract for ${id}`);
  hash.update(readFileSync(contract));
  const folder = uiFolder(id);
  if (folder) for (const file of filesUnder(folder)) hash.update(file.slice(folder.length)).update(readFileSync(file));
  hash.update(readFileSync(join(ROOT, "lib", "paper-boards.ts")));
  return hash.digest("hex").slice(0, 16);
}

const args = process.argv.slice(2);
const manifest = readManifest();
manifest.boards ??= {};

const update = args.indexOf("--update");
if (update >= 0) {
  const id = args[update + 1];
  const countAt = args.indexOf("--boards");
  manifest.boards[id] = {
    ...manifest.boards[id],
    hash: boardHash(id),
    boards: countAt >= 0 ? Number(args[countAt + 1]) : manifest.boards[id]?.boards ?? null,
    drawn: new Date().toISOString().slice(0, 10),
  };
  writeManifest(manifest);
  console.log(`Recorded ${id}: ${manifest.boards[id].hash}`);
  process.exit(0);
}

const stale = [];
for (const [id, entry] of Object.entries(manifest.boards)) {
  const now = boardHash(id);
  if (now !== entry.hash) stale.push(`  ${id}: drawn from ${entry.hash}, code is now ${now}`);
}
const drawn = Object.keys(manifest.boards).length;
if (stale.length) {
  console.log(`✗ Paper boards out of date (${stale.length}):`);
  for (const line of stale) console.log(line);
  console.log("Redraw them in the same turn (component-board steps in .claude/skills/paper-design), then --update <id>.");
  process.exit(1);
}
console.log(`✓ Paper boards match the code (${drawn} component${drawn === 1 ? "" : "s"} drawn)`);
