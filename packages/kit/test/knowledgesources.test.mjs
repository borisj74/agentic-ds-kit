/**
 * KnowledgeSources: rows, status words, the detail line, actions, labels, logic and the contract.
 * Server-rendered against the built kit (dist), so the first render is what these check.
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
let KnowledgeSources;
let logic;
let DEFAULT_KIT_LABELS;
let KitLabelsProvider;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ KnowledgeSources } = await import("../dist/ui/KnowledgeSources/KnowledgeSources.js"));
  logic = await import("../dist/ui/KnowledgeSources/knowledgeSources.logic.js");
  ({ DEFAULT_KIT_LABELS, KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

const SOURCES = [
  { id: "a", name: "pricing-handbook.pdf", type: "file", status: "ready", size: 2516582 },
  { id: "b", name: "docs.example.com", type: "site", status: "indexing", progress: 64, count: 142 },
  { id: "c", name: "Legal templates", type: "folder", status: "queued", count: 38 },
  { id: "d", name: "scan.pdf", type: "file", status: "failed", error: "Scanned PDF has no text layer" },
];
const noop = () => {};

describe("KnowledgeSources", () => {
  test("one row per source in a Card named Knowledge sources, every status in words", () => {
    const html = render(h(KnowledgeSources, { sources: SOURCES }));
    assert.match(html, /<ul[^>]*aria-label="Knowledge sources"/);
    assert.equal((html.match(/<li /g) ?? []).length, 4);
    for (const word of ["Ready", "Indexing…", "Queued", "Failed"]) assert.ok(html.includes(word), word);
    assert.match(html, /<article[^>]*aria-label="Knowledge sources"/);
    assert.match(html, /<h2[^>]*>Knowledge sources<\/h2>/);
    assert.match(html, /4 sources · 1 indexing · 1 failed/, "the header status line");
  });

  test("Ready is the check alone: its word is visually hidden; other statuses keep the word visible", () => {
    const html = render(h(KnowledgeSources, { sources: SOURCES }));
    assert.match(html, /<span class="[^"]*srOnly[^"]*">Ready<\/span>/);
    for (const word of ["Queued", "Failed"]) {
      assert.match(html, new RegExp(`<span class="[^"]*word[^"]*">${word}</span>`), word);
    }
  });

  test("the detail line says the type and size or count; failed shows the reason instead", () => {
    const html = render(h(KnowledgeSources, { sources: SOURCES }));
    assert.match(html, /File · 2\.4 MB/);
    assert.match(html, /Website · 142 pages/);
    assert.match(html, /Folder · 38 files/);
    assert.match(html, /Scanned PDF has no text layer/);
    assert.doesNotMatch(html, /File · scan/);
  });

  test("indexing rows show a kit Progress named by the source; others show none", () => {
    const html = render(h(KnowledgeSources, { sources: SOURCES }));
    assert.equal((html.match(/role="progressbar"/g) ?? []).length, 1);
    assert.match(html, /role="progressbar"[^>]*aria-label="docs\.example\.com"|aria-label="docs\.example\.com"[^>]*role="progressbar"/);
    assert.match(html, /64%/);
    assert.ok(/aria-label="docs\.example\.com"[\s\S]*Website · 142 pages[\s\S]*role="progressbar"|Website · 142 pages[\s\S]*role="progressbar"/.test(html), "the bar sits under the name and detail");
    const unknown = render(h(KnowledgeSources, { sources: [{ ...SOURCES[1], progress: undefined }] }));
    assert.doesNotMatch(unknown, /64%/);
  });

  test("Retry only on failed rows, named Retry plus the source; Remove on every row", () => {
    const html = render(h(KnowledgeSources, { sources: SOURCES, onRetry: noop, onRemove: noop }));
    assert.equal((html.match(/aria-label="Retry [^"]+"/g) ?? []).length, 1);
    assert.match(html, /aria-label="Retry scan\.pdf"/);
    for (const s of SOURCES) assert.ok(html.includes(`aria-label="Remove ${s.name}"`), s.name);
    const bare = render(h(KnowledgeSources, { sources: SOURCES }));
    assert.doesNotMatch(bare, /Retry|Remove /);
  });

  test("one Add source button shows with any add callback; the file input stays hidden", () => {
    const both = render(h(KnowledgeSources, { sources: SOURCES, onAddWebsite: noop, onUpload: noop, accept: ".pdf" }));
    assert.equal((both.match(/>Add source</g) ?? []).length, 1);
    assert.match(both, /<input[^>]*type="file"[^>]*tabindex="-1"[^>]*aria-hidden="true"|<input[^>]*type="file"[^>]*aria-hidden="true"/);
    const sites = render(h(KnowledgeSources, { sources: SOURCES, onAddWebsite: noop }));
    assert.match(sites, />Add source</);
    assert.doesNotMatch(sites, /type="file"/);
    const folders = render(h(KnowledgeSources, { sources: SOURCES, onConnectFolder: noop, folders: [] }));
    assert.match(folders, />Add source</, "Connect a folder alone is enough");
    const handlerOnly = render(h(KnowledgeSources, { sources: SOURCES, onConnectFolder: noop }));
    assert.doesNotMatch(handlerOnly, /Add source/, "Connect a folder needs folders too");
    const none = render(h(KnowledgeSources, { sources: SOURCES }));
    assert.doesNotMatch(none, /Add source/);
  });

  test("an empty list renders a kit Empty, and the live region starts empty", () => {
    const html = render(h(KnowledgeSources, { sources: [], onAddWebsite: noop }));
    assert.match(html, /No sources yet/);
    assert.match(html, />Add source</, "the Add source button sits under the Empty");
    assert.doesNotMatch(html, /0 sources/, "no status line when empty");
    assert.doesNotMatch(html, /<ul/);
    assert.match(html, /<p[^>]*aria-live="polite"[^>]*><\/p>/);
  });

  test("an iconSrc shows as a square Avatar", () => {
    const html = render(h(KnowledgeSources, { sources: [{ ...SOURCES[1], iconSrc: "https://docs.example.com/favicon.ico" }] }));
    assert.match(html, /favicon\.ico/);
  });

  test("labels come from KitLabelsProvider", () => {
    const html = render(
      h(KitLabelsProvider, { labels: { knowledgeSources: "Wissensquellen", ready: "Bereit" } }, h(KnowledgeSources, { sources: SOURCES })),
    );
    assert.match(html, /aria-label="Wissensquellen"/);
    assert.match(html, /Bereit/);
  });
});

describe("knowledgeSources.logic", () => {
  const live = (ids) => ids.map((id) => ({ id }));
  const rowsOf = (ids) => ids.map((id) => ({ id, source: { id }, leaving: false }));
  const shape = (rows) => rows.map((r) => (r.leaving ? `-${r.id}` : r.id)).join(" ");

  test("a removed source stays as a leaving row in its old place", () => {
    assert.equal(shape(logic.reconcileRows(rowsOf(["a", "b", "c"]), live(["a", "c"]))), "a -b c");
    assert.equal(shape(logic.reconcileRows(rowsOf(["a", "b", "c"]), live(["b", "c"]))), "-a b c");
  });

  test("a remove in the same update as an add and a reorder keeps the leaving row after its old neighbour", () => {
    assert.equal(shape(logic.reconcileRows(rowsOf(["a", "b", "c"]), live(["c", "a", "d"]))), "c a -b d");
  });

  test("a second update while a row is leaving keeps it; a leaving id that returns is live again", () => {
    const first = logic.reconcileRows(rowsOf(["a", "b", "c"]), live(["a", "c"]));
    const second = logic.reconcileRows(first, live(["a", "c", "d"]));
    assert.equal(shape(second), "a -b c d");
    const third = logic.reconcileRows(second, live(["a", "b", "c", "d"]));
    assert.equal(shape(third), "a b c d");
  });

  test("focus after remove goes to the next live row, else null", () => {
    const rows = logic.reconcileRows(rowsOf(["a", "b", "c", "d"]), live(["a", "d"]));
    assert.equal(shape(rows), "a -b -c d");
    assert.equal(logic.focusAfterRemove(rows, "b"), "d");
    assert.equal(logic.focusAfterRemove(logic.reconcileRows(rowsOf(["a", "b"]), live(["a"])), "b"), null);
  });

  test("normalizeUrl adds https, keeps http, and rejects what does not parse", () => {
    assert.equal(logic.normalizeUrl("  example.com/docs "), "https://example.com/docs");
    assert.equal(logic.normalizeUrl("http://example.com"), "http://example.com/");
    for (const bad of ["", "   ", "example", "not a url", "ftp://example.com", "https://.com", "localhost"]) {
      assert.equal(logic.normalizeUrl(bad), null, bad);
    }
  });

  test("cleanAddress trims and drops http(s):// and a trailing slash", () => {
    assert.equal(logic.cleanAddress("  https://example.com/docs/ "), "example.com/docs");
    assert.equal(logic.cleanAddress("HTTP://www.example.com//"), "www.example.com");
    assert.equal(logic.cleanAddress("   "), "");
  });

  test("uploads split by accept (extensions, types, type/*) and the largest size", () => {
    const file = (name, type, size = 10) => ({ name, type, size });
    assert.ok(logic.matchesAccept(file("a.PDF", ""), ".pdf,.md"));
    assert.ok(logic.matchesAccept(file("a.png", "image/png"), "image/*"));
    assert.ok(logic.matchesAccept(file("a.bin", ""), undefined));
    assert.ok(!logic.matchesAccept(file("a.zip", "application/zip"), ".pdf, .md"));
    const reasons = { tooLarge: "big", wrongType: "type" };
    const { accepted, rejected } = logic.sortUploads(
      [file("ok.pdf", "application/pdf"), file("huge.pdf", "application/pdf", 99), file("x.zip", "application/zip")],
      ".pdf",
      50,
      reasons,
    );
    assert.deepEqual(accepted.map((f) => f.name), ["ok.pdf"]);
    assert.deepEqual(rejected.map((r) => [r.file.name, r.reason]), [["huge.pdf", "big"], ["x.zip", "type"]]);
  });

  test("siteKey matches the same site written different ways", () => {
    assert.equal(logic.siteKey("https://www.Example.com/docs/"), "example.com/docs");
    assert.equal(logic.siteKey("example.com/docs"), "example.com/docs");
  });
});

describe("KitLabels and contract", () => {
  test("the new keys have English defaults", () => {
    assert.equal(DEFAULT_KIT_LABELS.knowledgeSources, "Knowledge sources");
    assert.equal(DEFAULT_KIT_LABELS.pageCount(1), "1 page");
    assert.equal(DEFAULT_KIT_LABELS.fileCount(38), "38 files");
    assert.equal(DEFAULT_KIT_LABELS.indexingCount(2), "2 indexing");
    assert.equal(DEFAULT_KIT_LABELS.failedCount(1), "1 failed");
    assert.equal(DEFAULT_KIT_LABELS.sourceExists("example.com"), "example.com is already a source");
    assert.equal(DEFAULT_KIT_LABELS.addWebsite, "Add a website");
    assert.equal(DEFAULT_KIT_LABELS.fileTooLarge("20 MB"), "Larger than 20 MB");
    for (const key of ["noSources", "addSource", "uploadFiles", "addWebsite", "connectFolder", "allFoldersConnected", "fileTypeNotAccepted", "websiteUrl", "add", "invalidUrl", "indexing", "ready", "sourceFile", "sourceWebsite", "sourceFolder"]) {
      assert.equal(typeof DEFAULT_KIT_LABELS[key], "string", key);
    }
  });

  test("type and status are closed enums", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/knowledgesources.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.props.type.values, ["file", "site", "folder"]);
    assert.deepEqual(contract.props.status.values, ["queued", "indexing", "ready", "failed"]);
    for (const prop of ["onUpload", "onAddWebsite", "onConnectFolder", "folders", "accept", "maxFileSize", "maxSizeLabel"]) assert.ok(contract.props[prop], prop);
    assert.equal(contract.props.onAddFiles, undefined);
    assert.ok(contract.doNot.includes("Do not build a local dropdown elsewhere; use DropdownMenu"));
  });
});
