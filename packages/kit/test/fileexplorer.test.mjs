/**
 * FileExplorer: the tree logic (statuses, folder dots, filter, Only changed, which folders open, file
 * icons), the first render (letters and their words, the dot, the controls, the footer), the labels
 * and the contract. Server-rendered against the built kit (dist), so the first render is what these check.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let h;
let render;
let FileExplorer;
let logic;
let DEFAULT_KIT_LABELS;
let KitLabelsProvider;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ FileExplorer } = await import("../dist/ui/FileExplorer/FileExplorer.js"));
  logic = await import("../dist/ui/FileExplorer/fileExplorer.logic.js");
  ({ DEFAULT_KIT_LABELS, KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

export const TREE = [
  {
    name: "src",
    children: [
      {
        name: "app",
        children: [
          { name: "page.tsx", status: "modified" },
          { name: "layout.tsx" },
          { name: "globals.css", status: "modified" },
        ],
      },
      {
        name: "billing",
        children: [
          { name: "invoice.ts", status: "modified" },
          { name: "invoice.test.ts", status: "added" },
          { name: "legacyTotals.ts", status: "deleted" },
        ],
      },
      { name: "lib", children: [{ name: "format.ts" }, { name: "dates.ts" }] },
    ],
  },
  { name: "docs", children: [{ name: "billing.md", status: "added" }] },
  { name: "public", children: [{ name: "logo.svg" }] },
  { name: "package.json" },
  { name: "README.md" },
];

const ids = (items) => items.flatMap((item) => [item.id, ...(item.children ? ids(item.children) : [])]);
const icon = () => "File";

describe("FileExplorer logic", () => {
  test("indexTree: statuses by path, folders with changes, and the changed count", () => {
    const index = logic.indexTree(TREE);
    assert.equal(index.changed, 6);
    assert.equal(index.status.get("src/app/page.tsx"), "modified");
    assert.equal(index.status.get("src/billing/legacyTotals.ts"), "deleted");
    assert.deepEqual([...index.dirty].sort(), ["docs", "src", "src/app", "src/billing"]);
    assert.ok(!index.dirty.has("src/lib"), "an untouched folder has no dot");
  });

  test("no filter: the whole tree with path ids, and no folder opens by itself", () => {
    const shown = logic.shownTree(TREE, "", false, icon);
    assert.equal(shown.files, 12);
    assert.equal(shown.opened.size, 0);
    assert.ok(ids(shown.items).includes("src/billing/invoice.test.ts"));
  });

  test("filter keeps matching names and the folders that lead to them, and opens those folders", () => {
    const shown = logic.shownTree(TREE, "INVOICE", false, icon);
    assert.deepEqual(ids(shown.items), ["src", "src/billing", "src/billing/invoice.ts", "src/billing/invoice.test.ts"]);
    assert.deepEqual([...shown.opened].sort(), ["src", "src/billing"]);
    assert.equal(shown.files, 2);
  });

  test("a matching folder keeps what's inside but doesn't open nested folders on its own", () => {
    const shown = logic.shownTree(TREE, "src", false, icon);
    assert.ok(ids(shown.items).includes("src/lib/dates.ts"));
    assert.deepEqual([...shown.opened], []);
  });

  test("Only changed keeps touched files and opens the folders that lead to them", () => {
    const shown = logic.shownTree(TREE, "", true, icon);
    assert.equal(shown.files, 6);
    assert.ok(!ids(shown.items).includes("src/lib"), "an untouched folder is hidden");
    assert.ok(!ids(shown.items).includes("README.md"));
    assert.deepEqual([...shown.opened].sort(), ["docs", "src", "src/app", "src/billing"]);
  });

  test("filter and Only changed together, and a filter with no match", () => {
    assert.deepEqual(ids(logic.shownTree(TREE, "test", true, icon).items), ["src", "src/billing", "src/billing/invoice.test.ts"]);
    const none = logic.shownTree(TREE, "zzz", false, icon);
    assert.equal(none.items.length, 0);
    assert.equal(none.files, 0);
  });

  test("fileIconFor picks a Lucide icon from the extension, never a string from a new package", () => {
    const { fileIconFor } = logic;
    assert.notEqual(fileIconFor("a.tsx"), fileIconFor("a.json"));
    assert.equal(fileIconFor("a.ts"), fileIconFor("b.css"));
    assert.equal(fileIconFor("a.md"), fileIconFor("b.txt"));
    assert.equal(fileIconFor("a.png"), fileIconFor("b.svg"));
    assert.equal(fileIconFor("Makefile"), fileIconFor("a.unknown"));
  });
});

describe("FileExplorer first render", () => {
  const base = { tree: TREE, defaultOpen: ["src", "src/app", "src/billing", "docs"] };

  test("a Card with the title, a labelled filter and an Only changed button that is not pressed", () => {
    const out = render(h(FileExplorer, base));
    assert.match(out, /^<article/);
    assert.match(out, /<h3[^>]*>Files<\/h3>/);
    assert.match(out, /<input[^>]*aria-label="Filter files"[^>]*placeholder="Filter files"|<input[^>]*placeholder="Filter files"[^>]*aria-label="Filter files"/);
    assert.match(out, /<button[^>]*aria-pressed="false"[^>]*>.*?Only changed/s);
    assert.doesNotMatch(out, /_solid_\w+ _primary_/, "no solid primary");
  });

  test("tree roles: treeitems with levels, folders with aria-expanded, files with aria-selected", () => {
    const out = render(h(FileExplorer, { ...base, defaultSelected: "src/app/page.tsx" }));
    assert.match(out, /role="tree" aria-label="Files"/);
    assert.match(out, /role="treeitem"[^>]*aria-label="src, Contains changes"[^>]*aria-level="1"[^>]*aria-expanded="true"/);
    assert.match(out, /aria-label="page.tsx, Modified"[^>]*aria-level="3"[^>]*aria-selected="true"/);
    assert.match(out, /aria-label="layout.tsx"[^>]*aria-level="3"[^>]*aria-selected="false"/);
    assert.doesNotMatch(out, /aria-label="src[^"]*"[^>]*aria-selected/, "folders are not selectable");
  });

  test("letters M, A, D are hidden text beside the name; the word is in the row's name", () => {
    const out = render(h(FileExplorer, base));
    assert.match(out, /data-status="modified" aria-hidden="true">M</);
    assert.match(out, /data-status="added" aria-hidden="true">A</);
    assert.match(out, /data-status="deleted" aria-hidden="true">D</);
    assert.match(out, /aria-label="invoice.test.ts, Added"/);
    assert.match(out, /aria-label="legacyTotals.ts, Deleted"/);
    assert.match(out, /aria-label="docs, Contains changes"/);
    assert.match(out, /aria-label="lib"/, "an untouched folder reads its name only");
  });

  test("closed folders keep their rows in an inert group; no footer until a file is picked", () => {
    const out = render(h(FileExplorer, { tree: TREE }));
    assert.match(out, /data-tree-glide="" inert=""/);
    assert.doesNotMatch(out, /<footer/);
    const picked = render(h(FileExplorer, { ...base, defaultSelected: "src/billing/invoice.ts" }));
    assert.match(picked, /<footer[^>]*>.*src\/billing\/invoice\.ts.*<\/footer>/s);
  });

  test("Only changed: the button is pressed, untouched files are gone and the footer counts changes", () => {
    const out = render(h(FileExplorer, { tree: TREE, defaultOnlyChanged: true }));
    assert.match(out, /aria-pressed="true"/);
    assert.doesNotMatch(out, /aria-label="README.md"/);
    assert.match(out, /aria-label="src, Contains changes"[^>]*aria-expanded="true"/, "folders that lead to changes open");
    assert.match(out, /<footer[^>]*>.*6 files changed.*<\/footer>/s);
  });

  test("a filter with no match shows Empty with Clear filter, and the live region starts empty", () => {
    const out = render(h(FileExplorer, { tree: TREE, defaultFilter: "zzz" }));
    assert.match(out, /No file matches/);
    assert.match(out, /<button[^>]*>.*?Clear filter/s);
    assert.doesNotMatch(out, /role="tree"/);
    assert.match(out, /<p[^>]*aria-live="polite"[^>]*><\/p>/);
  });

  test("labels come from KitLabels", () => {
    const out = render(
      h(KitLabelsProvider, { labels: { files: "Dateien", fileModified: "Geändert", onlyChanged: "Nur geändert" } }, h(FileExplorer, base)),
    );
    assert.match(out, /Dateien/);
    assert.match(out, /aria-label="page.tsx, Geändert"/);
    assert.match(out, /Nur geändert/);
  });
});

describe("FileExplorer labels and contract", () => {
  test("ten KitLabels keys with English defaults", () => {
    const L = DEFAULT_KIT_LABELS;
    assert.equal(L.fileModified, "Modified");
    assert.equal(L.fileAdded, "Added");
    assert.equal(L.fileDeleted, "Deleted");
    assert.equal(L.folderHasChanges, "Contains changes");
    assert.equal(L.filterFiles, "Filter files");
    assert.equal(L.onlyChanged, "Only changed");
    assert.equal(L.clearFilter, "Clear filter");
    assert.equal(L.filesChanged(6), "6 files changed");
    assert.equal(L.filesChanged(1), "1 file changed");
    assert.equal(L.filesMatch(0), "No file matches");
    assert.equal(L.filesMatch(1), "1 file matches");
    assert.equal(L.filesMatch(3), "3 files match");
    assert.equal(L.onlyChangedState(true), "Showing changed files only");
    assert.equal(L.onlyChangedState(false), "Showing all files");
  });

  test("the contract: closed status enum, every prop, organism, in the index", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/fileexplorer.json", import.meta.url), "utf8"));
    const index = JSON.parse(readFileSync(new URL("../contracts/index.json", import.meta.url), "utf8"));
    assert.equal(contract.level, "organism");
    assert.deepEqual(contract.props.status.values, ["modified", "added", "deleted"]);
    for (const prop of ["tree", "title", "open", "defaultOpen", "onOpenChange", "selected", "defaultSelected", "onSelectedChange", "onlyChanged", "defaultOnlyChanged", "onOnlyChangedChange", "filter", "defaultFilter", "onFilterChange", "fileIcon"]) {
      assert.ok(contract.props[prop], `${prop} in the contract`);
    }
    assert.ok(index.some((entry) => entry.id === "fileexplorer" && entry.level === "organism"));
  });

  test("TreeViewBase and useFlip stay internal: the package entry exports only FileExplorer and TreeView", () => {
    const entry = readFileSync(new URL("../ui/TreeView/index.ts", import.meta.url), "utf8");
    assert.doesNotMatch(entry, /TreeViewBase/);
    const own = readFileSync(new URL("../ui/FileExplorer/index.ts", import.meta.url), "utf8");
    assert.doesNotMatch(own, /useFlip|TreeViewBase/);
    const src = readFileSync(new URL("../src/index.ts", import.meta.url), "utf8");
    assert.doesNotMatch(src, /useFlip|TreeViewBase/);
  });
});
