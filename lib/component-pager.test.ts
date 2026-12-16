import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { componentNavLinks, componentNeighbors } from "./playground-nav";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

describe("Component pager", () => {
  const links = componentNavLinks();

  test("every component page links to the pages before and after it in the nav", () => {
    assert.ok(links.length > 2);
    links.forEach((link, index) => {
      const { prev, next } = componentNeighbors(link.id);
      assert.equal(prev?.href ?? null, links[index - 1]?.href ?? null, `${link.id}: previous`);
      assert.equal(next?.href ?? null, links[index + 1]?.href ?? null, `${link.id}: next`);
    });
  });

  test("the first page has only Next, the last only Previous", () => {
    const first = componentNeighbors(links[0].id);
    const last = componentNeighbors(links[links.length - 1].id);
    assert.equal(first.prev, null);
    assert.ok(first.next);
    assert.ok(last.prev);
    assert.equal(last.next, null);
  });

  test("component pages render the pager, below Related", () => {
    for (const page of ["app/components/[slug]/page.tsx", "app/components/button/page.tsx"]) {
      assert.match(read(page), /footer=\{<DocPageExtras slug=/, page);
    }
    const extras = read("app/components/DocPageExtras.tsx");
    assert.match(extras, /componentNeighbors\(slug\)/);
    const related = extras.indexOf("<RelatedCards");
    const pager = extras.indexOf('aria-label="Component pages"');
    assert.ok(related > 0 && pager > related, "pager comes after Related");
  });
});
