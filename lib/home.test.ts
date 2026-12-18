import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import index from "agentic-ds-kit/contracts/index.json";
import { STAR_THRESHOLD, starCountLabel } from "./github-stars";
import { HOME_COUNTS, countEntries } from "./home-counts";
import { LIBRARY_BLOCKS, LIBRARY_SCREENS, newInLatestRelease } from "./home-library";
import review from "./home-review.sample.json";
import { AUDIENCES, FOOTER_COLUMNS, HOME_FAQ, NAV_LINKS } from "./home.sample";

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
});

describe("landing page content", () => {
  test("three audiences, one line each, the agreed designers headline", () => {
    assert.deepEqual(
      AUDIENCES.map((audience) => audience.label),
      ["Designers", "Engineers", "Product"],
    );
    for (const audience of AUDIENCES) assert.ok(audience.line.length > 0 && !audience.line.includes("\n"));
    assert.equal(AUDIENCES[0].headline, "The design system sets the rules. Agents follow them");
  });

  test("FAQ ids are unique", () => {
    assert.equal(new Set(HOME_FAQ.map((item) => item.id)).size, HOME_FAQ.length);
  });

  test("the review sample is real review output", () => {
    assert.equal(typeof review.score.value, "number");
    assert.equal(review.errors, 0);
  });
});

describe("library New marks", () => {
  const changelog = [
    "## [Unreleased]",
    "### Added",
    "- **SoonScreen.** A new screen not yet shipped.",
    "## [1.2.0] - 2026-12-16",
    "### Added",
    "- **FreshScreen.** A new screen for operators.",
    "- **Ledger block.** What a ledger shows.",
    "- **Button `size`.** An option, not a new part.",
    "### Fixed",
    "- **OldCard.** A new fix, not a part.",
    "## [1.1.0] - 2026-11-01",
    "### Added",
    "- **OlderScreen.** A new screen from before.",
  ].join("\n");

  test("names only the parts the latest release added", () => {
    assert.deepEqual([...newInLatestRelease(changelog)].sort(), ["freshscreen", "ledger"]);
  });

  test("marks a library card that shipped in the latest release", () => {
    const latest = newInLatestRelease(readFileSync(join(ROOT, "CHANGELOG.md"), "utf8"));
    const chat = LIBRARY_SCREENS.find((card) => card.id === "agent-chat-workspace");
    assert.equal(chat?.tag, latest.has("agentchatworkspacescreen") ? "New" : undefined);
    for (const card of [...LIBRARY_BLOCKS, ...LIBRARY_SCREENS]) assert.ok(card.tag === undefined || card.tag === "New");
  });
});

describe("GitHub star count", () => {
  test("hidden below the threshold, missing or failed", () => {
    assert.equal(starCountLabel(null), null);
    assert.equal(starCountLabel(0), null);
    assert.equal(starCountLabel(STAR_THRESHOLD - 1), null);
  });

  test("shown from the threshold, with thousands separators", () => {
    assert.equal(STAR_THRESHOLD, 25);
    assert.equal(starCountLabel(25), "25");
    assert.equal(starCountLabel(1204), "1,204");
  });
});
