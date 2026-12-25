/**
 * contracts/index.json intents, levels and summaries stay in sync with each contract (the contract
 * wins), and contracts/index.compact.json is what the index generates.
 * Fix drift with: npm run sync:index -w agentic-ds-kit
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { compactIndex, compactIsCurrent, findDrift } from "../scripts/sync-index-intents.mjs";

test("every index intent matches its contract", () => {
  const { drift } = findDrift();
  assert.deepEqual(
    drift.filter((row) => row.field === "intent").map((row) => row.id),
    [],
    "index intents differ from their contracts; run npm run sync:index -w agentic-ds-kit",
  );
});

test("every index level matches its contract", () => {
  const { drift } = findDrift();
  assert.deepEqual(
    drift.filter((row) => row.field === "level").map((row) => row.id),
    [],
    "index levels differ from their contracts; run npm run sync:index -w agentic-ds-kit",
  );
});

test("every index summary matches its contract", () => {
  const { drift } = findDrift();
  assert.deepEqual(
    drift.filter((row) => row.field === "summary").map((row) => row.id),
    [],
    "index summaries differ from their contracts; run npm run sync:index -w agentic-ds-kit",
  );
});

test("index.compact.json is current", () => {
  assert.ok(compactIsCurrent(findDrift().index), "index.compact.json is stale; run npm run sync:index -w agentic-ds-kit");
});

test("the compact index lists every live piece once, with a purpose, and stays small", () => {
  const { index } = findDrift();
  const text = compactIndex(index);
  const rows = JSON.parse(text);
  const live = index.filter((row) => row.status !== "deprecated");
  assert.deepEqual(rows.map((row) => row.id), live.map((row) => row.id));
  for (const [i, row] of rows.entries()) {
    assert.equal(row.path, live[i].path, row.id);
    assert.equal(row.level, live[i].level, row.id);
    assert.equal(row.kind, live[i].kind, row.id);
    assert.ok(row.purpose, `${row.id} has a purpose`);
  }
  assert.equal(text.split("\n").length, live.length + 3, "one row per line");
  // An agent reads it in one call. Shorten purposes before raising this.
  assert.ok(Buffer.byteLength(text) < 60_000, `${Buffer.byteLength(text)} bytes`);
});

test("the package exports the compact index", () => {
  assert.match(import.meta.resolve("agentic-ds-kit/contracts/index.compact.json"), /contracts\/index\.compact\.json$/);
});
