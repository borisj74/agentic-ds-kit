/**
 * DataGrid in a DOM: Tab skips locked cells, a select picked before Tab stays, expand controls call
 * back, and locks hold when the grid stacks. Uses jsdom; runs against the built kit (dist).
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
let DataGrid;
let width = 800;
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
    CSS: window.CSS ?? { escape: (value) => String(value).replace(/["\\]/g, "\\$&") },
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
  // jsdom lays nothing out: the grid reads its own width to decide whether to stack.
  window.Element.prototype.getBoundingClientRect = () => ({ width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0 });
  window.HTMLElement.prototype.scrollIntoView = () => {};
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  ({ DataGrid } = await import("../dist/ui/DataGrid/DataGrid.js"));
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
  // One view at a time.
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

const click = (target) => act(async () => target.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
const tab = (target, shiftKey = false) =>
  act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true })));
const named = (container, name) => container.querySelector(`[aria-label="${name}"]`);

const COLUMNS = [
  { key: "a", header: "A" },
  { key: "b", header: "B", readOnly: true },
  { key: "c", header: "C" },
];
const ROWS = [
  { id: "1", a: "a1", b: "b1", c: "c1" },
  { id: "2", a: "a2", b: "b2", c: "c2" },
  { id: "3", a: "a3", b: "b3", c: "c3" },
];
const secondReadOnly = (row) => row.id === "2";

describe("DataGrid locks in a DOM", { skip }, () => {
  test("Tab skips a locked column and a read-only row, both ways", async () => {
    width = 800;
    const { container } = await mount(h(DataGrid, { columns: COLUMNS, defaultRows: ROWS, isRowReadOnly: secondReadOnly }));
    await click(named(container, "A, row 1: a1"));
    await tab(document.activeElement);
    assert.equal(document.activeElement.getAttribute("aria-label"), "C, row 1");
    await tab(document.activeElement);
    assert.equal(document.activeElement.getAttribute("aria-label"), "A, row 3");
    await tab(document.activeElement, true);
    assert.equal(document.activeElement.getAttribute("aria-label"), "C, row 1");
  });

  test("a select picked before Tab keeps its new value", async () => {
    width = 800;
    const saved = [];
    const options = [{ value: "x", label: "Ex" }, { value: "y", label: "Why" }];
    const columns = [{ key: "a", header: "A" }, { key: "s", header: "S", type: "select", options }, { key: "c", header: "C" }];
    const { container } = await mount(
      h(DataGrid, { columns, defaultRows: [{ id: "1", a: "a1", s: "x", c: "c1" }], onRowsChange: (rows) => saved.push(rows) }),
    );
    await click(named(container, "A, row 1: a1"));
    await tab(document.activeElement);
    const trigger = document.activeElement;
    await click(trigger);
    const why = [...document.querySelectorAll('[role="menu"] [role^="menuitem"], [role="option"]')].find((item) => item.textContent.includes("Why"));
    await click(why);
    await tab(container.querySelector('[data-key="s"] button'));
    assert.equal(saved.at(-1)[0].s, "y");
  });

  test("the expand control asks for the next state", async () => {
    width = 800;
    const calls = [];
    const { container } = await mount(
      h(DataGrid, {
        columns: COLUMNS,
        defaultRows: ROWS,
        expanded: { id: "1", content: "Detail" },
        onExpandedChange: (...args) => calls.push(args),
      }),
    );
    await click(named(container, "Show details, row 1"));
    await click(named(container, "Show details, row 2"));
    assert.deepEqual(calls, [["1", false], ["2", true]]);
  });

  test("stacked: locked fields stay text, read-only rows have no Remove, detail shows", async () => {
    width = 300;
    const { container } = await mount(
      h(DataGrid, {
        columns: COLUMNS,
        defaultRows: ROWS,
        isRowReadOnly: secondReadOnly,
        canRemoveRows: true,
        expanded: { id: "2", content: "Detail" },
        onExpandedChange() {},
      }),
    );
    const [first, second] = container.querySelectorAll("li");
    await click(first.querySelector("button[aria-expanded]"));
    await click(second.querySelector("button[aria-expanded]"));
    assert.equal(first.querySelectorAll("input").length, 2, "B is locked on every row");
    assert.ok(named(first, "Remove row 1") || [...first.querySelectorAll("button")].some((b) => b.textContent === "Remove"));
    assert.equal(second.querySelectorAll("input").length, 0);
    assert.ok(![...second.querySelectorAll("button")].some((b) => b.textContent === "Remove"));
    assert.ok(second.textContent.includes("Detail"));
  });
});
