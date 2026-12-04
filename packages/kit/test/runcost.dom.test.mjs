/**
 * RunCost in a DOM: the tick pulses once per live crossing (never on first load), Raise cap keeps the
 * tick and shrinks the fill share, a new pauseAt moves the tick, and the actions call back. Uses jsdom
 * (kit devDependency). Runs against the built kit (dist); CSS is stubbed.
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
let RunCost;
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
  ({ RunCost } = await import("../dist/ui/RunCost/RunCost.js"));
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

const pulses = (container) => container.querySelectorAll("[data-pulse]").length;
const tick = (container) => container.querySelector("[data-tick]");
const meter = (container) => container.querySelector('[role="progressbar"]');

describe("RunCost live changes", { skip }, () => {
  test("first load does not pulse, even past the tick", async () => {
    const { container } = await mount(h(RunCost, { spent: 9, cap: 10, status: "paused" }));
    assert.equal(pulses(container), 0);
  });

  test("crossing the tick pulses once; moving on past it does not pulse again", async () => {
    const { container, rerender } = await mount(h(RunCost, { spent: 6, cap: 10 }));
    await rerender(h(RunCost, { spent: 7.5, cap: 10, status: "near-cap" }));
    assert.equal(pulses(container), 0);
    await rerender(h(RunCost, { spent: 8, cap: 10, status: "paused" }));
    assert.equal(pulses(container), 1);
    assert.equal(container.querySelector("[data-pulse]").getAttribute("data-pulse"), "1");
    await rerender(h(RunCost, { spent: 8.2, cap: 10, status: "paused" }));
    assert.equal(container.querySelector("[data-pulse]").getAttribute("data-pulse"), "1");
  });

  test("Raise cap keeps the tick at pauseAt% and the fill eases to its new share without a pulse", async () => {
    const { container, rerender } = await mount(h(RunCost, { spent: 8, cap: 10, status: "paused", onRaiseCap() {} }));
    assert.equal(tick(container).style.insetInlineStart, "80%");
    assert.equal(meter(container).getAttribute("aria-valuenow"), "80");
    await rerender(h(RunCost, { spent: 8, cap: 20, status: "paused", onRaiseCap() {} }));
    assert.equal(tick(container).style.insetInlineStart, "80%");
    assert.equal(meter(container).getAttribute("aria-valuenow"), "40");
    assert.equal(pulses(container), 0);
  });

  test("a new pauseAt moves the tick", async () => {
    const { container, rerender } = await mount(h(RunCost, { spent: 2, cap: 10 }));
    await rerender(h(RunCost, { spent: 2, cap: 10, pauseAt: 90 }));
    assert.equal(tick(container).style.insetInlineStart, "90%");
  });

  test("Raise cap, Pause and Resume call their callbacks", async () => {
    const calls = [];
    const { container, rerender } = await mount(
      h(RunCost, { spent: 7.4, cap: 10, status: "near-cap", onRaiseCap: () => calls.push("raise"), onPause: () => calls.push("pause"), onResume: () => calls.push("resume") }),
    );
    const click = (label) => act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes(label)).click());
    await click("Raise cap");
    await click("Pause");
    await rerender(h(RunCost, { spent: 8, cap: 10, status: "paused", onRaiseCap: () => calls.push("raise"), onResume: () => calls.push("resume") }));
    await click("Resume");
    assert.deepEqual(calls, ["raise", "pause", "resume"]);
  });

  test("no live region is added on live changes", async () => {
    const { container, rerender } = await mount(h(RunCost, { spent: 6, cap: 10 }));
    await rerender(h(RunCost, { spent: 8, cap: 10, status: "paused" }));
    const live = [...container.querySelectorAll('[role="status"], [aria-live]')].filter((node) => !node.closest('[aria-hidden="true"]'));
    assert.equal(live.length, 0, "only the hidden NumberTransition carries aria-live");
  });
});
