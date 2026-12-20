import assert from "node:assert/strict";
import { describe, test } from "node:test";
import index from "../packages/kit/contracts/index.json";
import { buildLlmsTxt, SITE } from "../scripts/build-llms-txt.mjs";
import { BLOCK_DOCS } from "./blocks";
import { PATTERN_VIEWS } from "./pattern-screens";

interface Row {
  id: string;
  group: string;
  kind?: string;
  status?: string;
}

const rows = index as Row[];
const text: string = buildLlmsTxt();
const lines = text.split("\n");
const live = (row: Row) => row.status !== "deprecated";

/** The entry line that links to this URL, or undefined. */
const entryFor = (url: string) => lines.find((line) => line.startsWith("- [") && line.includes(`](${url}):`));

describe("llms.txt", () => {
  test("first line names the site: # Nistha", () => {
    assert.equal(lines[0], "# Nistha");
  });

  test("sections in order: Foundations, Components, Blocks, Screens, Patterns", () => {
    const headings = lines.filter((line) => line.startsWith("## "));
    assert.deepEqual(headings, ["## Foundations", "## Components", "## Blocks", "## Screens", "## Patterns"]);
  });

  test("one Foundations entry pointing at the foundations page", () => {
    assert.ok(entryFor(`${SITE}/foundations`));
    assert.equal(lines.filter((line) => line.includes("/foundations")).length, 1);
  });

  test("every non-deprecated component links to /components/{id}", () => {
    const components = rows.filter((row) => row.group === "component" && row.kind !== "block" && live(row));
    assert.ok(components.length > 0);
    for (const row of components) assert.ok(entryFor(`${SITE}/components/${row.id}`), `missing component ${row.id}`);
  });

  test("every non-deprecated block links to its BLOCK_DOCS slug", () => {
    const slugById = new Map(BLOCK_DOCS.map((doc) => [doc.contract.id, doc.slug]));
    const blocks = rows.filter((row) => row.kind === "block" && live(row));
    assert.ok(blocks.length > 0);
    for (const row of blocks) {
      const slug = slugById.get(row.id);
      assert.ok(slug, `no BLOCK_DOCS entry for ${row.id}`);
      assert.ok(entryFor(`${SITE}/blocks/${slug}`), `missing block ${row.id} at /blocks/${slug}`);
    }
    assert.ok(entryFor(`${SITE}/blocks/eval-suite`));
  });

  test("every non-deprecated screen links to /screens/{id}, and screens are not components", () => {
    const screens = rows.filter((row) => row.group === "screen" && live(row));
    assert.ok(screens.length > 0);
    for (const row of screens) {
      assert.ok(entryFor(`${SITE}/screens/${row.id}`), `missing screen ${row.id}`);
      assert.ok(!entryFor(`${SITE}/components/${row.id}`), `screen ${row.id} listed as a component`);
    }
    assert.ok(text.includes("[SettingsPreferencesScreen]"));
  });

  test("every non-deprecated pattern page is listed at /patterns/{id}, and nothing else", () => {
    const deprecated = new Set(rows.filter((row) => row.group === "pattern" && !live(row)).map((row) => row.id));
    const patterns = Object.keys(PATTERN_VIEWS).filter((id) => !deprecated.has(id));
    for (const id of patterns) assert.ok(entryFor(`${SITE}/patterns/${id}`), `missing pattern ${id}`);
    const listed = lines.filter((line) => line.includes(`](${SITE}/patterns/`));
    assert.equal(listed.length, patterns.length);
    assert.ok(!text.includes("/patterns/layouts"));
  });

  test("deprecated rows are left out", () => {
    const deprecated = rows.filter((row) => row.group !== "foundation" && !live(row));
    assert.ok(deprecated.length > 0);
    // A pattern id can match a live block's slug (run-detail), so patterns are checked by their /patterns/ URL.
    for (const row of deprecated) {
      const url = row.group === "pattern" ? `/patterns/${row.id})` : `/${row.id})`;
      assert.ok(!text.includes(url), `deprecated ${row.id} is listed`);
    }
    for (const slug of ["plans"]) assert.ok(!text.includes(`/blocks/${slug})`));
  });

  test("each entry is one line with a description", () => {
    for (const line of lines.filter((row) => row.startsWith("- "))) assert.match(line, /^- \[[^\]]+\]\(https:\/\/[^)]+\): \S/);
  });
});
