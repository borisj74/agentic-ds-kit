import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import { ALL_BLOCK_DOCS } from "./blocks";
import { contractIntent } from "./component-contract";
import { COMPONENT_LEADS, componentLead, sentenceCount } from "./component-leads";
import { PATTERN_BLURBS } from "./pattern-screens";
import { COMPONENT_ITEMS, DEPRECATED_COMPONENT_ITEMS } from "./playground-nav";
import { ALL_SCREEN_DOCS } from "./screens";

const ROOT = resolve(import.meta.dirname, "..");
const tooLong = (entries: [string, string][]) =>
  entries.filter(([, lead]) => sentenceCount(lead) > 2).map(([id, lead]) => `${id} (${sentenceCount(lead)}): ${lead}`);

describe("page leads are one or two sentences", () => {
  test("components", () => {
    const ids = [...COMPONENT_ITEMS, ...DEPRECATED_COMPONENT_ITEMS];
    assert.deepEqual(tooLong(ids.map((id) => [id, componentLead(id)])), []);
  });

  test("blocks", () => {
    assert.deepEqual(tooLong(ALL_BLOCK_DOCS.map((doc) => [doc.slug, doc.lead])), []);
  });

  test("screens", () => {
    assert.deepEqual(tooLong(ALL_SCREEN_DOCS.map((doc) => [doc.slug, doc.lead])), []);
  });

  test("patterns", () => {
    assert.deepEqual(tooLong(Object.entries(PATTERN_BLURBS)), []);
  });

  test("a short component lead replaces a longer contract intent, never a missing one", () => {
    for (const [id, lead] of Object.entries(COMPONENT_LEADS)) {
      const intent = contractIntent(id);
      assert.ok(intent, `${id} has a contract intent`);
      assert.ok(lead.length < intent.length, `${id}: the lead is shorter than the intent`);
    }
  });

  test("no component doc says “One piece.”", () => {
    const dir = join(ROOT, "app/components");
    const hits = readdirSync(dir)
      .filter((name) => name.endsWith(".tsx"))
      .filter((name) => readFileSync(join(dir, name), "utf8").includes("One piece."));
    assert.deepEqual(hits, []);
  });
});
