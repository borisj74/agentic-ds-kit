/**
 * ParallelAttempts in a DOM: live finishes draw their check, mark the first and are announced (never on
 * first load or progress), Use this one picks and moves focus to Undo, the others fold and open again
 * to re-pick, Undo returns focus, controlled picks, and reduced motion folds at once. Uses jsdom (kit
 * devDependency). Runs against the built kit (dist); CSS is stubbed.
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
let ParallelAttempts;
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
  ({ ParallelAttempts } = await import("../dist/ui/ParallelAttempts/ParallelAttempts.js"));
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

const noop = () => {};
const base = [
  { id: "opus", label: "Opus 5.5", status: "running", progress: 20 },
  { id: "sonnet", label: "Sonnet 5.5", status: "running", progress: 40 },
  { id: "haiku", label: "Haiku 5.5", status: "running", progress: 60 },
];
const withStatus = (changes) => base.map((a) => (changes[a.id] ? { ...a, status: changes[a.id] } : a));
const view = (attempts, props = {}) => h(ParallelAttempts, { title: "Summarise", attempts, onPick: noop, ...props });
const region = (container) => container.querySelector('[role="status"]').textContent;
const tile = (container, id) => container.querySelector(`li[data-attempt="${id}"]`);
/** Presses the button with this text, inside the attempt `id` when given. */
const press = (container, label, id) =>
  act(async () => [...(id ? tile(container, id) : container).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click());
const frames = () => act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

describe("ParallelAttempts live changes", { skip }, () => {
  test("first load is silent and still", async () => {
    const { container } = await mount(view(withStatus({ opus: "done", haiku: "failed" })));
    assert.equal(region(container), "");
    assert.equal(container.querySelectorAll("[data-first]").length, 0);
    assert.equal(container.querySelectorAll('[class*="strokeDraw"]').length, 0);
  });

  test("progress ticks are silent; finishing and failing are announced, the check draws, the first is marked", async () => {
    const { container, rerender } = await mount(view(base));
    await rerender(view(base.map((a) => ({ ...a, progress: a.progress + 10 }))));
    assert.equal(region(container), "", "progress is silent");
    await rerender(view(withStatus({ haiku: "failed" })));
    assert.equal(region(container), "Haiku 5.5: Failed");
    assert.equal(container.querySelectorAll("[data-first]").length, 0, "a failure is never first");
    await rerender(view(withStatus({ haiku: "failed", sonnet: "done" })));
    assert.equal(region(container), "Sonnet 5.5: Done");
    assert.equal(tile(container, "sonnet").querySelectorAll("[data-first]").length, 1);
    assert.equal(tile(container, "sonnet").querySelectorAll('[class*="strokeDraw"]').length, 1);
    await rerender(view(withStatus({ haiku: "failed", sonnet: "done", opus: "done" })));
    assert.equal(region(container), "Opus 5.5: Done");
    assert.equal(tile(container, "opus").querySelectorAll("[data-first]").length, 0, "only one first");
    assert.equal(tile(container, "sonnet").querySelectorAll("[data-first]").length, 1);
  });

  test("the winner drops its First badge for Picked; Undo brings First back", async () => {
    const { container, rerender } = await mount(view(base));
    await rerender(view(withStatus({ sonnet: "done" })));
    assert.equal(tile(container, "sonnet").querySelectorAll("[data-first]").length, 1);
    await press(container, "Use this one", "sonnet");
    assert.equal(tile(container, "sonnet").querySelectorAll("[data-first]").length, 0, "Picked says more than First");
    assert.equal(tile(container, "sonnet").querySelectorAll("[data-picked]").length, 1);
    await press(container, "Undo");
    assert.equal(tile(container, "sonnet").querySelectorAll("[data-first]").length, 1);
  });

  test("Use this one picks, announces, folds the others and moves focus to Undo; Undo brings focus back", async () => {
    const picks = [];
    const attempts = withStatus({ opus: "done", sonnet: "done", haiku: "failed" });
    const { container } = await mount(view(attempts, { onPick: (id) => picks.push(id) }));
    await press(container, "Use this one", "sonnet");
    assert.deepEqual(picks, ["sonnet"]);
    assert.equal(region(container), "Sonnet 5.5: Picked");
    assert.equal(tile(container, "sonnet").dataset.role, "winner");
    assert.equal(document.activeElement?.textContent.trim(), "Undo");
    const toggle = [...container.querySelectorAll("button")].find((b) => b.textContent.trim() === "2 other attempts");
    assert.equal(toggle?.getAttribute("aria-expanded"), "false");
    await frames();
    const panel = container.querySelector(`#${CSSEscape(toggle.getAttribute("aria-controls").split(" ")[0])}`);
    assert.equal(panel.className.includes("glideOpen"), false, "folded after the settle frame");
    assert.equal(tile(container, "sonnet").className.includes("glideOpen"), true, "the winner stays open in its row");
    await press(container, "Undo");
    assert.deepEqual(picks, ["sonnet", null]);
    assert.equal(tile(container, "sonnet").dataset.role, "open");
    assert.equal(document.activeElement?.dataset.action, "use");
    assert.equal(document.activeElement?.dataset.attempt, "sonnet");
    assert.equal(region(container), "Sonnet 5.5: Picked", "Undo is silent");
  });

  test("open the others and pick another", async () => {
    const picks = [];
    const attempts = withStatus({ opus: "done", sonnet: "done", haiku: "failed" });
    const { container } = await mount(view(attempts, { defaultPicked: "opus", onPick: (id) => picks.push(id) }));
    await press(container, "2 other attempts");
    const toggle = [...container.querySelectorAll("button")].find((b) => b.getAttribute("aria-expanded") !== null);
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    assert.equal(toggle.textContent.trim(), "Show less");
    await press(container, "Use this one", "sonnet");
    assert.deepEqual(picks, ["sonnet"]);
    assert.equal(tile(container, "sonnet").dataset.role, "winner");
    assert.equal(tile(container, "opus").dataset.role, "other");
  });

  test("controlled: the pick follows the picked prop", async () => {
    const picks = [];
    const attempts = withStatus({ opus: "done", sonnet: "done" });
    const { container, rerender } = await mount(view(attempts, { picked: null, onPick: (id) => picks.push(id) }));
    await press(container, "Use this one", "opus");
    assert.deepEqual(picks, ["opus"]);
    assert.equal(tile(container, "opus").dataset.role, "open", "waits for the parent");
    await rerender(view(attempts, { picked: "opus", onPick: noop }));
    assert.equal(tile(container, "opus").dataset.role, "winner");
    assert.equal(region(container), "Opus 5.5: Picked");
  });

  test("Discard calls back with the id", async () => {
    const gone = [];
    const { container } = await mount(view(withStatus({ haiku: "failed" }), { onDiscard: (id) => gone.push(id) }));
    await press(container, "Discard", "haiku");
    assert.deepEqual(gone, ["haiku"]);
  });

  test("reduced motion: a pick folds at once, no settle frame", async () => {
    const original = window.matchMedia;
    window.matchMedia = (query) => ({ matches: query.includes("reduce"), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    globalThis.matchMedia = window.matchMedia;
    try {
      const { container } = await mount(view(withStatus({ opus: "done", sonnet: "done" })));
      await press(container, "Use this one", "opus");
      const toggle = [...container.querySelectorAll("button")].find((b) => b.getAttribute("aria-expanded") !== null);
      const panel = container.querySelector(`#${CSSEscape(toggle.getAttribute("aria-controls").split(" ")[0])}`);
      assert.equal(panel.className.includes("glideOpen"), false);
      assert.equal(container.querySelector("ul[class*='faded']") !== null, true);
    } finally {
      window.matchMedia = original;
      globalThis.matchMedia = original;
    }
  });
});

/** React useId ids hold colons. */
function CSSEscape(id) {
  return id.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
}
