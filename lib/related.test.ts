import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { BLOCK_ITEMS, PATTERN_ITEMS, SCREEN_ITEMS, componentNavLinks } from "./playground-nav";
import { contractFor } from "./component-guidance";
import { RELATED_LIMIT, relatedFor, relatedTargets, type RelatedKind } from "./related";

const PAGES: [RelatedKind, string, string][] = [
  ...componentNavLinks().map(({ id, href }): [RelatedKind, string, string] => ["component", id, href]),
  ...BLOCK_ITEMS.map(({ id, slug }): [RelatedKind, string, string] => ["block", id, `/blocks/${slug}`]),
  ...SCREEN_ITEMS.map(({ slug }): [RelatedKind, string, string] => ["screen", slug, `/screens/${slug}`]),
  ...PATTERN_ITEMS.map(({ slug }): [RelatedKind, string, string] => ["pattern", slug, `/patterns/${slug}`]),
];
const REAL_HREFS = new Set(PAGES.map(([, , href]) => href));

describe("Related", () => {
  test("every target is a docs page in the nav", () => {
    for (const target of relatedTargets()) assert.ok(REAL_HREFS.has(target.href), target.href);
  });

  test(`at most ${RELATED_LIMIT} cards, each a real page, never the page itself, never twice`, () => {
    for (const [kind, id, href] of PAGES) {
      const links = relatedFor(kind, id);
      assert.ok(links.length <= RELATED_LIMIT, `${kind}:${id}`);
      assert.ok(links.every((link) => REAL_HREFS.has(link.href)), `${kind}:${id}`);
      assert.ok(links.every((link) => link.href !== href), `${kind}:${id} lists itself`);
      assert.equal(new Set(links.map((link) => link.key)).size, links.length, `${kind}:${id} has a duplicate`);
    }
  });

  test("every card has a name, a type and one line", () => {
    for (const [kind, id] of PAGES) {
      for (const link of relatedFor(kind, id)) {
        assert.ok(link.name && link.typeLabel && link.description, `${kind}:${id} → ${link.key}`);
        assert.ok(!/[.!?]\s+[A-Z]/.test(link.description), `${link.key}: one sentence`);
      }
    }
  });

  test("atoms skip “used in”: no blocks, screens or patterns they only appear inside", () => {
    const atoms = componentNavLinks().filter(({ id }) => contractFor(id)?.level === "atom");
    assert.ok(atoms.length > 5);
    for (const { id } of atoms) {
      const avoid = JSON.stringify(contractFor(id)?.doNotUseWhen ?? []).toLowerCase();
      for (const link of relatedFor("component", id)) {
        if (link.kind === "component") continue;
        // A block, screen or pattern may only show up because the atom's contract names it.
        assert.ok(avoid.includes(link.name.toLowerCase().replace(/[^a-z0-9]/g, "")) || avoid.includes(link.href.split("/").pop()!), `${id} → ${link.key}`);
      }
    }
  });

  test("what to use instead comes first", () => {
    assert.equal(relatedFor("component", "combobox")[0]?.name, "Select");
  });

  test("an unknown page gets no Related section", () => {
    assert.deepEqual(relatedFor("component", "not-a-component"), []);
  });
});
