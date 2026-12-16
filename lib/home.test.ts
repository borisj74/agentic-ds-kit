import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import index from "agentic-ds-kit/contracts/index.json";
import { HOME_COUNTS, countEntries } from "./home-counts";
import inspect from "./home-inspect.sample.json";
import review from "./home-review.sample.json";
import { ASK_AI, AUDIENCES, FOOTER_COLUMNS, HOME_FAQ, MCP_TOOLS, NAV_LINKS, SETUP_TABS } from "./home.sample";

const ROOT = resolve(import.meta.dirname, "..");
const HOME = join(ROOT, "app/_components/home");

/** An internal href opens a docs page: app/<path>/page.tsx exists, or a file in public/ (llms.txt is built there). */
function isDocsPage(href: string): boolean {
  if (href === "/llms.txt") return existsSync(join(ROOT, "scripts/build-llms-txt.mjs"));
  return existsSync(join(ROOT, "app", href, "page.tsx"));
}

describe("landing page counts", () => {
  test("come from contracts/index.json, deprecated entries left out", () => {
    const live = (index as { group: string; level?: string; status?: string }[]).filter((entry) => entry.status !== "deprecated");
    const atoms = live.filter((entry) => entry.group === "component" && entry.level === "atom").length;
    assert.equal(HOME_COUNTS.atoms, atoms);
    assert.equal(HOME_COUNTS.screens, live.filter((entry) => entry.group === "screen").length);
    assert.equal(HOME_COUNTS.components, HOME_COUNTS.atoms + HOME_COUNTS.molecules + HOME_COUNTS.organisms);
  });

  test("follow the catalog when it changes", () => {
    const counts = countEntries([
      { id: "a", group: "component", level: "atom" },
      { id: "b", group: "component", level: "block", kind: "block" },
      { id: "c", group: "component", level: "organism", status: "deprecated" },
      { id: "d", group: "pattern" },
    ]);
    assert.deepEqual(
      [counts.atoms, counts.blocks, counts.organisms, counts.patterns, counts.components],
      [1, 1, 0, 1, 1],
    );
  });

  test("no section hard-codes a catalog number", () => {
    for (const file of readdirSync(HOME).filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(HOME, file), "utf8");
      for (const value of [HOME_COUNTS.components, HOME_COUNTS.blocks, HOME_COUNTS.patterns, HOME_COUNTS.organisms]) {
        assert.ok(!new RegExp(`\\b${value} (components|blocks|patterns|organisms)\\b`).test(source), `${file} hard-codes ${value}`);
      }
    }
  });
});

describe("landing page links", () => {
  const internal = [
    ...NAV_LINKS,
    ...FOOTER_COLUMNS.flatMap((column) => column.items).map((item) => ({ id: item.id, href: item.href ?? "" })),
    ...AUDIENCES.map((audience) => ({ id: audience.id, href: audience.cta.href })),
    { id: "components", href: "/components" },
    { id: "blocks", href: "/blocks" },
    { id: "patterns", href: "/patterns" },
    { id: "screens", href: "/screens" },
    { id: "tokens", href: "/foundations" },
  ].filter((item) => item.href.startsWith("/"));

  test("every internal link opens a docs page", () => {
    const broken = internal.filter((item) => !isDocsPage(item.href)).map((item) => `${item.id}: ${item.href}`);
    assert.deepEqual(broken, []);
  });

  test("Ask an AI links point at llms.txt", () => {
    for (const item of ASK_AI) assert.match(decodeURIComponent(item.href ?? ""), /\/llms\.txt/);
  });
});

describe("landing page content", () => {
  test("three audiences, three points each, the agreed designers headline", () => {
    assert.deepEqual(
      AUDIENCES.map((audience) => audience.label),
      ["Designers", "Engineers", "Product managers"],
    );
    for (const audience of AUDIENCES) assert.equal(audience.points.length, 3);
    assert.equal(AUDIENCES[0].headline, "The design system sets the rules. Agents follow them.");
  });

  test("setup has a tab for Claude Code, Cursor and Codex", () => {
    assert.deepEqual(
      SETUP_TABS.map((tab) => tab.label),
      ["Claude Code", "Cursor", "Codex"],
    );
  });

  test("FAQ ids are unique", () => {
    assert.equal(new Set(HOME_FAQ.map((item) => item.id)).size, HOME_FAQ.length);
  });

  test("MCP tools exist in the kit's MCP server", () => {
    const server = readFileSync(join(ROOT, "packages/kit/bin/mcp.mjs"), "utf8");
    for (const tool of MCP_TOOLS) assert.ok(server.includes(`"${tool.id}"`), tool.id);
  });

  test("CLI samples are real review and inspect output", () => {
    assert.equal(typeof review.score.value, "number");
    assert.equal(review.errors, 0);
    assert.ok(inspect.total > 0 && inspect.levels.length > 0);
    assert.deepEqual(inspect.landmarks, { main: 1, h1: 1 });
  });
});
