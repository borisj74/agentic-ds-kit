/**
 * Every contract says where it sits with `level` (atom, molecule, organism, block, template).
 * Blocks are `block`, patterns and screens are `template`, and no component is `template`.
 * The index copies `level` from each contract (see scripts/sync-index-intents.mjs).
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LEVELS } from "../scripts/sync-index-intents.mjs";

const kitRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const contractsDir = join(kitRoot, "contracts");
const patternsDir = join(contractsDir, "patterns");
const screensDir = join(contractsDir, "screens");

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

const components = readdirSync(contractsDir)
  .filter((file) => file.endsWith(".json") && file !== "index.json" && file !== "index.compact.json")
  .map((file) => ({ file, contract: readJson(join(contractsDir, file)) }));

const patterns = readdirSync(patternsDir)
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({ file, contract: readJson(join(patternsDir, file)) }));

const screens = readdirSync(screensDir)
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({ file, contract: readJson(join(screensDir, file)) }));

const index = readJson(join(contractsDir, "index.json"));

test("LEVELS lists the five levels, smallest first", () => {
  assert.deepEqual([...LEVELS], ["atom", "molecule", "organism", "block", "template"]);
});

test("every contract has a known level", () => {
  const bad = [...components, ...patterns, ...screens]
    .filter(({ contract }) => !LEVELS.includes(contract.level))
    .map(({ file, contract }) => `${file}: ${contract.level ?? "(none)"}`);
  assert.deepEqual(bad, [], "contracts with a missing or unknown level");
});

test("every non-foundation index row has a known level", () => {
  const bad = index
    .filter((row) => row.group !== "foundation")
    .filter((row) => !LEVELS.includes(row.level))
    .map((row) => `${row.id}: ${row.level ?? "(none)"}`);
  assert.deepEqual(bad, [], "index rows with a missing or unknown level");
});

test("foundation index rows have no level", () => {
  const bad = index.filter((row) => row.group === "foundation" && "level" in row).map((row) => row.id);
  assert.deepEqual(bad, [], "tokens are a foundation, not a level");
});

test("blocks are level block, and only blocks are", () => {
  const notBlockLevel = components
    .filter(({ contract }) => contract.kind === "block" && contract.level !== "block")
    .map(({ file }) => file);
  assert.deepEqual(notBlockLevel, [], 'kind: "block" contracts must be level block');

  const notKindBlock = [...components, ...patterns, ...screens]
    .filter(({ contract }) => contract.level === "block" && contract.kind !== "block")
    .map(({ file }) => file);
  assert.deepEqual(notKindBlock, [], 'level block contracts must have kind: "block"');
});

test("patterns are level template, and no component is", () => {
  const notTemplate = patterns.filter(({ contract }) => contract.level !== "template").map(({ file }) => file);
  assert.deepEqual(notTemplate, [], "pattern contracts must be level template");

  const componentTemplates = components
    .filter(({ contract }) => contract.level === "template")
    .map(({ file }) => file);
  assert.deepEqual(componentTemplates, [], "components cannot be level template");
});

test("screens are kind screen and level template, with a screen index row", () => {
  assert.ok(screens.length > 0, "contracts/screens/ has at least one screen");
  for (const { file, contract } of screens) {
    assert.equal(contract.kind, "screen", `${file}: kind`);
    assert.equal(contract.level, "template", `${file}: level`);
    const row = index.find((entry) => entry.id === contract.id);
    assert.ok(row, `${file}: no index row`);
    assert.equal(row.group, "screen", `${file}: index group`);
    assert.equal(row.kind, "screen", `${file}: index kind`);
    assert.equal(row.path, `contracts/screens/${file}`, `${file}: index path`);
  }
  const stray = index.filter((row) => (row.group === "screen") !== (row.kind === "screen")).map((row) => row.id);
  assert.deepEqual(stray, [], 'group "screen" if and only if kind "screen"');
});

test("screen contracts have the screen fields and compose only kit components", () => {
  const fields = ["id", "kind", "status", "level", "intent", "useWhen", "doNotUseWhen", "props", "states", "a11y", "responsive", "doNot", "snippet", "composes"];
  const componentIds = new Set(index.filter((row) => row.group === "component").map((row) => row.id));
  for (const { file, contract } of screens) {
    for (const field of fields) assert.ok(field in contract, `${file}: missing ${field}`);
    // Every screen has default, loading and empty first; the rest are optional extras the docs preview toggles.
    assert.deepEqual(contract.states.page.slice(0, 3), ["default", "loading", "empty"], `${file}: states.page`);
    assert.ok(contract.states.page.slice(3).every((state) => ["live", "blocked", "edited", "high-risk", "changes-requested", "drawer-open", "needs-attention", "filtered-empty", "create-agent", "new-agent-setup", "past-due", "invoices-tab", "activity-tab", "detail-open", "agents-only", "test-run", "thinking", "awaiting-approval", "approved", "error", "incident", "approvals-cleared", "mitigated", "resolved", "running", "regression", "promoted"].includes(state)), `${file}: states.page extras`);
    const unknown = contract.composes.filter((id) => !componentIds.has(id));
    assert.deepEqual(unknown, [], `${file}: composes ids not in contracts/index.json`);
  }
});
