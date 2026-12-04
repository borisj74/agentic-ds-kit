/**
 * FileExplorer in a DOM: typing a filter, Only changed, Clear filter, picking a file, opening a folder
 * with the keyboard, what the live region says (and what it never says), and the live-change motion:
 * rows that stay glide, new rows rise, rows that leave fade as aria-hidden inert ghosts that are
 * removed. Nothing moves on first render or under prefers-reduced-motion.
 * Uses jsdom (kit devDependency). Runs against the built kit (dist); CSS imports are stubbed.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { after, before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "export default new Proxy({}, { get: (_, key) => typeof key === 'string' ? key : undefined });", shortCircuit: true };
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
let FileExplorer;
let reduced = false;
const mounted = [];

const TREE = [
  {
    name: "src",
    children: [
      { name: "app", children: [{ name: "page.tsx", status: "modified" }, { name: "layout.tsx" }, { name: "globals.css", status: "modified" }] },
      {
        name: "billing",
        children: [
          { name: "invoice.ts", status: "modified" },
          { name: "invoice.test.ts", status: "added" },
          { name: "legacyTotals.ts", status: "deleted" },
        ],
      },
      { name: "lib", children: [{ name: "format.ts" }] },
    ],
  },
  { name: "docs", children: [{ name: "billing.md", status: "added" }] },
  { name: "README.md" },
];

function installDom() {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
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
  window.matchMedia = (query) => ({
    matches: query.includes("reduce") ? reduced : false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  globalThis.matchMedia = window.matchMedia;
  // jsdom has no layout: give each row a 24px box by its place among the visible rows, so useFlip
  // can measure. Rows in an inert (closed) group are skipped by useFlip itself.
  window.HTMLElement.prototype.getBoundingClientRect = function rect() {
    const rows = [...document.querySelectorAll("[data-path] > :first-child")].filter((row) => !row.closest("[inert]"));
    const at = rows.indexOf(this);
    const top = at < 0 ? 0 : at * 24;
    return { top, left: 0, right: 300, bottom: top + 24, width: 300, height: at < 0 ? 0 : 24, x: 0, y: top };
  };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

before(async () => {
  if (skip) return;
  installDom();
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  ({ FileExplorer } = await import("../dist/ui/FileExplorer/FileExplorer.js"));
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

const live = (container) => container.querySelector("p[aria-live]").textContent;
const button = (container, text) => [...container.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
const item = (container, path) => container.querySelector(`[data-path="${path}"]`);
const paths = (container) =>
  [...container.querySelectorAll("[role=tree] [data-path]")].filter((el) => !el.closest("[inert]")).map((el) => el.getAttribute("data-path"));
const click = (el) => act(async () => el.click());
const key = (el, k) => act(async () => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })));

async function type(container, text) {
  const input = container.querySelector('input[aria-label="Filter files"]');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await act(async () => {
    setter.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const wait = (ms) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe("FileExplorer (DOM)", { skip }, () => {
  test("typing a filter keeps matches, opens their folders and announces the count; Clear filter restores", async () => {
    const calls = [];
    const { container } = await mount(h(FileExplorer, { tree: TREE, onFilterChange: (value) => calls.push(value) }));
    assert.equal(live(container), "", "nothing on first render");
    assert.deepEqual(paths(container), ["src", "docs", "README.md"]);
    await type(container, "invoice");
    assert.deepEqual(calls, ["invoice"]);
    assert.deepEqual(paths(container), ["src", "src/billing", "src/billing/invoice.ts", "src/billing/invoice.test.ts"]);
    assert.equal(item(container, "src/billing").getAttribute("aria-expanded"), "true");
    assert.equal(live(container), "2 files match");
    await type(container, "nothing-here");
    assert.match(container.textContent, /No file matches/);
    assert.equal(live(container), "No file matches");
    await click(button(container, "Clear filter"));
    assert.deepEqual(paths(container), ["src", "docs", "README.md"], "folders the filter opened close again");
    assert.equal(live(container), "", "clearing the filter says nothing");
  });

  test("Only changed hides untouched files, presses the button, counts changes and is announced", async () => {
    const calls = [];
    const { container } = await mount(h(FileExplorer, { tree: TREE, onOnlyChangedChange: (on) => calls.push(on) }));
    const toggle = button(container, "Only changed");
    assert.equal(toggle.getAttribute("aria-pressed"), "false");
    await click(toggle);
    assert.deepEqual(calls, [true]);
    assert.equal(toggle.getAttribute("aria-pressed"), "true");
    assert.ok(!paths(container).includes("README.md"));
    assert.ok(!paths(container).includes("src/lib"));
    assert.ok(paths(container).includes("src/billing/legacyTotals.ts"));
    assert.match(container.querySelector("footer").textContent, /6 files changed/);
    assert.equal(live(container), "Showing changed files only");
    await click(toggle);
    assert.equal(live(container), "Showing all files");
  });

  test("clicking a file selects it, calls back and shows its path; a folder opens and closes instead", async () => {
    const picked = [];
    const opened = [];
    const { container } = await mount(
      h(FileExplorer, { tree: TREE, defaultOpen: ["src"], onSelectedChange: (path) => picked.push(path), onOpenChange: (open) => opened.push(open) }),
    );
    const app = item(container, "src/app");
    await click(app);
    assert.equal(app.getAttribute("aria-expanded"), "true");
    assert.deepEqual(opened.at(-1).sort(), ["src", "src/app"]);
    assert.ok(app.querySelector('[role="group"]').closest("[inert]") === null, "open group is not inert");
    const page = item(container, "src/app/page.tsx");
    await click(page);
    assert.deepEqual(picked, ["src/app/page.tsx"]);
    assert.equal(page.getAttribute("aria-selected"), "true");
    assert.equal(app.getAttribute("aria-selected"), null, "folders carry no aria-selected");
    assert.match(container.querySelector("footer").textContent, /src\/app\/page\.tsx/);
    await click(app);
    assert.equal(app.getAttribute("aria-expanded"), "false");
    assert.ok(app.querySelector('[role="group"]').closest("[inert]"), "closed group is inert");
    assert.equal(live(container), "", "selection and folders are not announced");
  });

  test("arrow keys: Right opens a folder, Down moves, Enter selects a file", async () => {
    const picked = [];
    const { container } = await mount(h(FileExplorer, { tree: TREE, onSelectedChange: (path) => picked.push(path) }));
    const docs = item(container, "docs");
    await key(docs, "ArrowRight");
    assert.equal(docs.getAttribute("aria-expanded"), "true");
    await key(docs, "Enter");
    assert.equal(docs.getAttribute("aria-expanded"), "false", "Enter on a folder toggles it");
    await key(docs, "ArrowRight");
    await key(item(container, "docs/billing.md"), "Enter");
    assert.deepEqual(picked, ["docs/billing.md"]);
  });

  test("a live change: rows that stay glide, new rows rise, rows that leave fade as inert ghosts, then go", async () => {
    reduced = false;
    const { container } = await mount(h(FileExplorer, { tree: TREE, defaultOpen: ["src", "src/app"] }));
    assert.equal(container.querySelectorAll("[class*=riseIn]").length, 0, "first render is still");
    await click(button(container, "Only changed"));
    const ghosts = [...container.querySelectorAll("[class*=ghost] [aria-hidden='true'][class*=exit], [aria-hidden='true'][class*=exit]")];
    assert.ok(ghosts.length > 0, "untouched rows leave as ghosts");
    for (const ghost of ghosts) {
      assert.equal(ghost.inert, true);
      assert.ok(ghost.querySelector("[tabindex], [role], [id]") === null, "no focus stops, roles or ids");
      assert.ok(!ghost.hasAttribute("role"));
    }
    assert.ok(container.querySelector("[data-path] > [class*=riseIn]"), "rows shown for the first time rise in");
    assert.ok(
      [...container.querySelectorAll("[data-path] > :first-child")].some((row) => row.style.transition.includes("--motion-enter-duration")),
      "rows that stay glide on the enter tokens",
    );
    assert.equal(live(container), "Showing changed files only", "ghosts are not counted");
    await wait(600);
    assert.equal(container.querySelectorAll("[aria-hidden='true'][class*=exit]").length, 0, "ghosts are removed after the fade");
  });

  test("reduced motion: no ghosts, no rise, no transforms; the change still lands", async () => {
    reduced = true;
    const { container } = await mount(h(FileExplorer, { tree: TREE, defaultOpen: ["src", "src/app"] }));
    await click(button(container, "Only changed"));
    assert.equal(container.querySelectorAll("[class*=exit]").length, 0);
    assert.equal(container.querySelectorAll("[class*=riseIn]").length, 0);
    assert.ok([...container.querySelectorAll("[data-path] > :first-child")].every((row) => row.style.transform === ""));
    assert.ok(!paths(container).includes("README.md"));
    reduced = false;
  });
});
