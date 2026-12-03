/**
 * ListView rows with a toggle: only the focused row's Switch and actions are in the tab order, arrow
 * keys still move between rows, and lists without toggle keep every trailing control out of the tab
 * order. Also ScheduledRuns' Switch and Run now call back. jsdom drives it. Runs against the built kit.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { after, afterEach, before, describe, test } from "node:test";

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

let h;
let act;
let createRoot;
let ListView;
let ScheduledRuns;
let dom;
const mounted = [];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  if (skip) return;
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  for (const [key, value] of Object.entries({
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
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
  })) {
    if (key === "window") value.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = await import("react-dom/client"));
  ({ ListView } = await import("../dist/ui/ListView/ListView.js"));
  ({ ScheduledRuns } = await import("../dist/ui/ScheduledRuns/ScheduledRuns.js"));
});

async function unmountAll() {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
}

afterEach(async () => {
  if (!skip) await unmountAll();
});

after(async () => {
  if (skip) return;
  await unmountAll();
  dom.window.close();
});

async function mount(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return container;
}

const rows = () => Array.from(document.querySelectorAll("[role=listitem]"));
const controls = (row) => Array.from(row.querySelectorAll("button"));
const tabs = (row) => controls(row).map((el) => el.tabIndex);

const ITEMS = [
  { id: "a", primary: "Daily digest", actions: [{ id: "run", label: "Run now", icon: "Play" }], toggle: { checked: true, label: "Daily digest on schedule" } },
  { id: "b", primary: "Invoice sweep", actions: [{ id: "run", label: "Run now", icon: "Play" }], toggle: { checked: false, label: "Invoice sweep on schedule" } },
  { id: "c", primary: "Backup check", actions: [{ id: "run", label: "Run now", icon: "Play" }], toggle: { checked: true, label: "Backup check on schedule" } },
];

describe("ListView toggle rows: keyboard", { skip }, () => {
  test("only the focused row's Switch and actions are in the tab order", async () => {
    await mount(h(ListView, { label: "Runs", items: ITEMS, actionsReveal: "hover" }));
    const [a, b, c] = rows();
    assert.deepEqual([a, b, c].map((row) => row.tabIndex), [0, -1, -1]);
    assert.deepEqual(tabs(a), [0, 0], "first row: Run now and Switch reachable by Tab");
    assert.deepEqual(tabs(b), [-1, -1]);
    assert.deepEqual(tabs(c), [-1, -1]);

    await act(async () => b.focus());
    assert.deepEqual(tabs(a), [-1, -1]);
    assert.deepEqual(tabs(b), [0, 0]);
    assert.deepEqual(tabs(c), [-1, -1]);
  });

  test("arrow keys still move between rows, and the controls follow", async () => {
    await mount(h(ListView, { label: "Runs", items: ITEMS }));
    const [a, b] = rows();
    await act(async () => a.focus());
    await act(async () => {
      a.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    assert.equal(document.activeElement, b);
    assert.deepEqual(tabs(b), [0, 0]);
    assert.deepEqual(tabs(a), [-1, -1]);
  });

  test("arrow keys on the Switch do not move rows", async () => {
    await mount(h(ListView, { label: "Runs", items: ITEMS }));
    const [a] = rows();
    const sw = a.querySelector("[role=switch]");
    await act(async () => sw.focus());
    await act(async () => {
      sw.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    assert.equal(document.activeElement, sw);
  });

  test("without toggle, trailing controls stay out of the tab order (unchanged)", async () => {
    await mount(h(ListView, { label: "Runs", items: ITEMS.map((item) => ({ ...item, toggle: undefined })) }));
    for (const row of rows()) assert.deepEqual(tabs(row), [-1]);
  });

  test("the Switch calls onToggle with the row and the new state", async () => {
    const calls = [];
    await mount(h(ListView, { label: "Runs", items: ITEMS, onToggle: (id, checked) => calls.push([id, checked]) }));
    await act(async () => rows()[0].querySelector("[role=switch]").click());
    await act(async () => rows()[1].querySelector("[role=switch]").click());
    assert.deepEqual(calls, [["a", false], ["b", true]]);
  });
});

describe("ScheduledRuns: Switch and Run now", { skip }, () => {
  test("Switch pauses and resumes, Run now runs, New schedule calls onCreate", async () => {
    const calls = [];
    const now = Date.now();
    await mount(
      h(ScheduledRuns, {
        runs: [
          { id: "digest", name: "Daily digest", schedule: "Weekdays at 9:00", state: "active", nextRunAt: now + 60_000 },
          { id: "sweep", name: "Invoice sweep", schedule: "Every hour", state: "paused" },
        ],
        onPause: (id) => calls.push(["pause", id]),
        onResume: (id) => calls.push(["resume", id]),
        onRunNow: (id) => calls.push(["run", id]),
        onCreate: () => calls.push(["create"]),
      }),
    );
    const byLabel = (label) => document.querySelector(`[aria-label="${label}"]`);
    await act(async () => byLabel("Daily digest on schedule").click());
    await act(async () => byLabel("Invoice sweep on schedule").click());
    await act(async () => byLabel("Run Daily digest now").click());
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent.trim() === "New schedule").click());
    assert.deepEqual(calls, [["pause", "digest"], ["resume", "sweep"], ["run", "digest"], ["create"]]);
  });
});
