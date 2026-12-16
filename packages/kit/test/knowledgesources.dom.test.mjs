/**
 * KnowledgeSources in a DOM: a removed row folds in place while the list keeps updating, focus moves
 * to the next row (or Add source) after a remove, and the Add source menu: menu keys, the website and
 * folder steps (Back, Escape), inline address errors, and uploads split into accepted and rejected.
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
  // One view at a time, so a menu left open by an earlier test never shows up in this one.
  while (mounted.length) {
    const previous = mounted.pop();
    await act(async () => previous.unmount());
  }
  document.body.innerHTML = "";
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

  test("focus moves to the next row's Remove, and to Add source after the last row", async () => {
    setExit(0);
    let sources = [src("a"), src("b"), src("c")];
    const view = (list) =>
      h(KnowledgeSources, { sources: list, onAddWebsite: () => {}, onRemove: (id) => (sources = sources.filter((s) => s.id !== id)) });
    const { container, rerender } = await mount(view(sources));

    removeButton(container, "b").focus();
    await act(async () => removeButton(container, "b").click());
    await rerender(view(sources));
    assert.ok(document.activeElement === removeButton(container, "c"));

    await act(async () => removeButton(container, "c").click());
    await rerender(view(sources));
    assert.equal(document.activeElement?.textContent?.trim(), "Add source");
  });
});

describe("KnowledgeSources header status line", { skip }, () => {
  test("the status line follows the sources; a change is announced, the first load is not", async () => {
    const view = (list) => h(KnowledgeSources, { sources: list });
    const { container, rerender } = await mount(view([src("a", "indexing"), src("b", "queued")]));
    const live = () => container.querySelector("[aria-live]").textContent;
    assert.match(container.textContent, /2 sources · 1 indexing/);
    assert.equal(live(), "");
    await rerender(view([src("a", "ready"), src("b", "indexing")]));
    assert.match(container.textContent, /2 sources · 1 indexing/);
    assert.match(live(), /a\.pdf, Ready/);
    await rerender(view([src("a", "ready"), src("b", "ready")]));
    assert.match(live(), /b\.pdf, Ready\. 2 sources$/);
  });
});

describe("KnowledgeSources Add source menu", { skip }, () => {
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
  const items = () => Array.from(document.querySelectorAll("[role='menuitem']"));
  const item = (text) => items().find((el) => el.textContent.includes(text));
  const panel = () => document.querySelector("[role='dialog']");
  async function openMenu(container) {
    await act(async () => addButton(container).click());
    await wait(5);
  }
  async function openWebsiteStep(container) {
    await openMenu(container);
    await act(async () => item("Add a website").click());
    await wait(5);
  }

  test("the menu has menu rows for each handler, in a Popover, and arrow keys, Home and End move focus", async () => {
    const { container } = await mount(
      h(KnowledgeSources, { sources: [], onUpload: () => {}, onAddWebsite: () => {}, onConnectFolder: () => {}, folders: [], maxSizeLabel: "PDF, max 20 MB" }),
    );
    assert.equal(addButton(container).getAttribute("aria-haspopup"), "dialog");
    await openMenu(container);
    assert.ok(panel(), "the Popover panel is open");
    assert.equal(document.querySelector("[role='menu']").getAttribute("aria-label"), "Add source");
    assert.deepEqual(
      items().map((el) => el.textContent.trim()),
      ["Upload filesPDF, max 20 MB", "Add a website", "Connect a folder"],
    );
    assert.ok(document.activeElement === items()[0], "the first row takes focus");
    const menu = document.querySelector("[role='menu']");
    await press(menu, "ArrowDown");
    assert.ok(document.activeElement === items()[1]);
    await press(menu, "End");
    assert.ok(document.activeElement === items()[2]);
    await press(menu, "ArrowDown");
    assert.ok(document.activeElement === items()[0], "wraps");
    await press(menu, "ArrowUp");
    assert.ok(document.activeElement === items()[2]);
    await press(menu, "Home");
    assert.ok(document.activeElement === items()[0]);
  });

  test("only the items whose handlers are passed show", async () => {
    const { container } = await mount(h(KnowledgeSources, { sources: [], onAddWebsite: () => {} }));
    await openMenu(container);
    assert.deepEqual(items().map((el) => el.textContent.trim()), ["Add a website"]);
  });

  test("the website step: empty does nothing, a bad address errors and keeps the value, a good one is cleaned and added", async () => {
    const added = [];
    const sources = [{ id: "s", name: "docs.example.com", type: "site", status: "ready" }];
    const { container } = await mount(h(KnowledgeSources, { sources, onAddWebsite: (address) => added.push(address), onRemove: () => {} }));
    await openWebsiteStep(container);
    assert.match(panel().textContent, /Add a website/, "the step title");
    const input = panel().querySelector("input");
    assert.equal(input.getAttribute("aria-label"), "Website address");
    assert.equal(input.getAttribute("spellcheck"), "false");
    assert.equal(input.getAttribute("autocomplete"), "off");
    assert.ok(document.activeElement === input, "the field takes focus");

    await press(input, "Enter");
    assert.deepEqual(added, []);
    assert.doesNotMatch(panel().textContent, /Enter a web address/, "empty is not an error");
    assert.ok(document.activeElement === input);

    await type(input, "not a url");
    await press(input, "Enter");
    assert.match(panel().textContent, /Enter a web address, like example\.com\/docs/);
    assert.equal(input.getAttribute("aria-invalid"), "true");
    assert.ok(input.getAttribute("aria-describedby")?.includes("address-error"), "the error describes the field");
    assert.equal(input.value, "not a url");

    await type(input, "https://www.docs.example.com/");
    await press(input, "Enter");
    assert.match(panel().textContent, /docs\.example\.com is already a source/);

    await type(input, "  https://help.example.com/guides/ ");
    await press(input, "Enter");
    assert.deepEqual(added, ["help.example.com/guides"]);
    assert.equal(panel(), null, "the menu closes");
    assert.ok(document.activeElement === addButton(container), "focus returns to Add source");
  });

  test("Escape in a step goes back to the menu, a second Escape closes it; Back does the same", async () => {
    const { container } = await mount(h(KnowledgeSources, { sources: [], onAddWebsite: () => {}, onUpload: () => {} }));
    await openWebsiteStep(container);
    await press(panel().querySelector("input"), "Escape");
    assert.ok(panel(), "still open");
    assert.ok(item("Upload files"), "back on the menu");
    assert.ok(document.activeElement === item("Add a website"), "focus returns to the row that opened the step");
    await press(document.activeElement, "Escape");
    assert.equal(panel(), null, "closed");
    assert.ok(document.activeElement === addButton(container));

    await openWebsiteStep(container);
    const back = panel().querySelector("button[aria-label='Previous']");
    assert.ok(back, "a Back button named Previous");
    await act(async () => back.click());
    assert.ok(item("Add a website"));
  });

  test("Connect a folder lists the folders; picking one closes the menu; none left says so", async () => {
    const picked = [];
    const folders = [
      { key: "support", name: "Support macros", detail: "Google Drive · 64 files" },
      { key: "sales", name: "Sales playbooks" },
    ];
    const view = (list) => h(KnowledgeSources, { sources: [], onConnectFolder: (key) => picked.push(key), folders: list });
    const { container, rerender } = await mount(view(folders));
    await openMenu(container);
    await act(async () => item("Connect a folder").click());
    await wait(5);
    assert.match(panel().textContent, /Connect a folder/);
    assert.deepEqual(items().map((el) => el.textContent.trim()), ["Support macrosGoogle Drive · 64 files", "Sales playbooks"]);
    assert.ok(document.activeElement === items()[0]);
    await act(async () => items()[1].click());
    assert.deepEqual(picked, ["sales"]);
    assert.equal(panel(), null);

    await rerender(view([]));
    await openMenu(container);
    await act(async () => item("Connect a folder").click());
    await wait(5);
    assert.match(panel().textContent, /All folders connected/);
  });

  test("Upload files closes the menu and opens the picker; turned-down files come back with a reason and are announced", async () => {
    let got = null;
    const { container } = await mount(
      h(KnowledgeSources, {
        sources: [],
        onUpload: (accepted, rejected) => (got = { accepted, rejected }),
        accept: ".pdf,.md",
        maxFileSize: 1024,
        maxSizeLabel: "PDF or MD, max 1 KB",
      }),
    );
    const input = container.querySelector("input[type='file']");
    let opened = 0;
    input.click = () => {
      opened += 1;
    };
    await openMenu(container);
    await act(async () => item("Upload files").click());
    assert.equal(opened, 1);
    assert.equal(panel(), null, "the menu closes first");
    const files = [
      new window.File(["x"], "notes.md", { type: "text/markdown" }),
      new window.File(["x".repeat(2048)], "big.pdf", { type: "application/pdf" }),
      new window.File(["x"], "scan.zip", { type: "application/zip" }),
    ];
    Object.defineProperty(input, "files", { value: files, configurable: true });
    await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
    assert.deepEqual(got.accepted.map((f) => f.name), ["notes.md"]);
    assert.deepEqual(
      got.rejected.map((r) => [r.file.name, r.reason]),
      [
        ["big.pdf", "Larger than 1 KB"],
        ["scan.zip", "This file type isn't accepted"],
      ],
    );
    const live = container.querySelector("[aria-live]").textContent;
    assert.match(live, /big\.pdf, Larger than 1 KB/);
    assert.match(live, /scan\.zip, This file type isn't accepted/);
  });
});
