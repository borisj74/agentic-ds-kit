/**
 * KnowledgeSources in a DOM: a removed row folds in place while the list keeps updating, focus moves
 * to the next row (or Add website) after a remove, and the address field validates inline.
 * Uses jsdom (kit devDependency). Runs against the built kit (dist); CSS imports are stubbed.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { after, before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  JSDOM = null;
}
const skip = JSDOM ? false : "jsdom is not installed";

let dom;
let h;
let act;
let createRoot;
let KnowledgeSources;
const mounted = [];

function installDom() {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
    PointerEvent: window.PointerEvent ?? window.MouseEvent,
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: (callback) => setTimeout(callback, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
  };
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.ResizeObserver = ResizeObserverStub;
  globalThis.ResizeObserver = ResizeObserverStub;
  window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  globalThis.matchMedia = window.matchMedia;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

before(async () => {
  if (skip) return;
  installDom();
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  ({ KnowledgeSources } = await import("../dist/ui/KnowledgeSources/KnowledgeSources.js"));
});

after(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
  dom.window.close();
});

async function mount(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return { container, rerender: (next) => act(async () => root.render(next)) };
}

const wait = (ms) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));

const src = (id, status = "ready") => ({ id, name: `${id}.pdf`, type: "file", status, size: 2048 });
const rowIds = (container) =>
  Array.from(container.querySelectorAll("li")).map((li) => {
    const name = li.querySelector("[id$='-name']").textContent.replace(".pdf", "");
    return li.hasAttribute("data-leaving") ? `-${name}` : name;
  });
const removeButton = (container, id) => container.querySelector(`button[aria-label="Remove ${id}.pdf"]`);

function setExit(ms) {
  document.documentElement.style.setProperty("--motion-exit-duration", `${ms}ms`);
}

describe("KnowledgeSources remove", { skip }, () => {
  test("a removed row stays in place, inert, while the list updates, then drops after the fold", async () => {
    setExit(80);
    let sources = [src("a"), src("b"), src("c")];
    const view = (list) => h(KnowledgeSources, { sources: list, onRemove: (id) => (sources = sources.filter((s) => s.id !== id)) });
    const { container, rerender } = await mount(view(sources));

    await act(async () => removeButton(container, "b").click());
    await rerender(view(sources));
    assert.deepEqual(rowIds(container), ["a", "-b", "c"]);
    const leaving = container.querySelector("li[data-leaving]");
    assert.equal(leaving.getAttribute("aria-hidden"), "true");
    assert.ok(leaving.hasAttribute("inert"));

    // The list changes mid-fold: a status update, a new source and a reorder.
    sources = [src("c", "indexing"), src("a"), src("d", "queued")];
    await rerender(view(sources));
    assert.deepEqual(rowIds(container), ["c", "a", "-b", "d"]);
    assert.equal(container.querySelectorAll("li").length, 4, "no duplicate row for the same id");

    await wait(120);
    assert.deepEqual(rowIds(container), ["c", "a", "d"]);
    setExit(0);
  });

  test("focus moves to the next row's Remove, and to Add website after the last row", async () => {
    setExit(0);
    let sources = [src("a"), src("b"), src("c")];
    const view = (list) =>
      h(KnowledgeSources, { sources: list, onAddWebsite: () => {}, onRemove: (id) => (sources = sources.filter((s) => s.id !== id)) });
    const { container, rerender } = await mount(view(sources));

    removeButton(container, "b").focus();
    await act(async () => removeButton(container, "b").click());
    await rerender(view(sources));
    assert.equal(document.activeElement, removeButton(container, "c"));

    await act(async () => removeButton(container, "c").click());
    await rerender(view(sources));
    assert.equal(document.activeElement?.textContent?.trim(), "Add source");
  });
});

describe("KnowledgeSources add website", { skip }, () => {
  async function type(input, value) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => {
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  async function press(target, key) {
    await act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
  }
  const addButton = (container) => Array.from(container.querySelectorAll("button")).find((b) => b.textContent.trim() === "Add source");
  async function openWebsiteField(container) {
    assert.equal(addButton(container).getAttribute("aria-haspopup"), "menu");
    await act(async () => addButton(container).click());
    const item = Array.from(document.querySelectorAll("[role='menuitem']")).find((el) => el.textContent.trim() === "Add website");
    assert.ok(item, "Add website menu item");
    await act(async () => item.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  }

  test("a bad address shows an inline error and keeps the value; a good one is added with https", async () => {
    const added = [];
    const sources = [{ id: "s", name: "docs.example.com", type: "site", status: "ready" }];
    const { container } = await mount(h(KnowledgeSources, { sources, onAddWebsite: (url) => added.push(url) }));
    await openWebsiteField(container);
    const input = container.querySelector("input[type='text'], input:not([type])");
    assert.equal(document.activeElement, input, "the field takes focus");

    await type(input, "not a url");
    await press(input, "Enter");
    assert.match(container.textContent, /Enter a web address, like example\.com\/docs/);
    assert.equal(input.value, "not a url");
    assert.deepEqual(added, []);

    await type(input, "https://www.docs.example.com/");
    await press(input, "Enter");
    assert.match(container.textContent, /docs\.example\.com is already a source/);

    await type(input, "help.example.com");
    await press(input, "Enter");
    assert.deepEqual(added, ["https://help.example.com/"]);
    assert.equal(container.querySelector("input"), null, "the field closes");
    assert.equal(document.activeElement, addButton(container), "focus returns to Add source");
  });

  test("Upload files opens the hidden file picker, and picked files go to onAddFiles", async () => {
    const picked = [];
    const { container } = await mount(h(KnowledgeSources, { sources: [], onAddFiles: (files) => picked.push(...files), maxSizeLabel: "PDF, max 20 MB" }));
    const input = container.querySelector("input[type='file']");
    let opened = 0;
    input.click = () => {
      opened += 1;
    };
    await act(async () => addButton(container).click());
    const item = Array.from(document.querySelectorAll("[role='menuitem']")).find((el) => el.textContent.includes("Upload files"));
    assert.match(item.textContent, /PDF, max 20 MB/, "the limits line sits under the item");
    await act(async () => item.click());
    assert.equal(opened, 1);
    const file = new window.File(["x"], "notes.md", { type: "text/markdown" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
    assert.deepEqual(picked.map((f) => f.name), ["notes.md"]);
  });

  test("Escape closes the field and returns focus", async () => {
    const { container } = await mount(h(KnowledgeSources, { sources: [], onAddWebsite: () => {} }));
    await openWebsiteField(container);
    await press(container.querySelector("input"), "Escape");
    assert.equal(container.querySelector("input"), null);
    assert.equal(document.activeElement, addButton(container));
  });
});
