/**
 * Component motion: state-driven, with the rest markup unchanged. Badge crossfades its text on a real
 * change through kit BlurCrossfade; a resting Badge stays plain. Runs against the built kit (dist).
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
let renderToStaticMarkup;
let Badge;
let ToolCallCard;
const mounted = [];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Badge } = await import("../dist/ui/Badge/Badge.js"));
  ({ ToolCallCard } = await import("../dist/ui/ToolCallCard/ToolCallCard.js"));
  if (skip) return;
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  for (const [key, value] of Object.entries({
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
  })) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  // A real exit timing, so exit tests have to wait for it.
  window.document.documentElement.style.setProperty("--motion-exit-duration", "60ms");
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = await import("react-dom/client"));
});

after(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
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

describe("Badge crossfade", () => {
  test("a resting badge is plain markup, with no crossfade layers", () => {
    const html = renderToStaticMarkup(h(Badge, { tone: "info" }, "Running"));
    assert.match(html, /^<span[^>]*>Running<\/span>$/);
  });

  test("a text change crossfades: the old words leave aria-hidden, the new ones arrive", { skip }, async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    await act(async () => root.render(h(Badge, { tone: "info" }, "Running")));
    await act(async () => root.render(h(Badge, { tone: "success" }, "Done")));
    await act(async () => {
      await Promise.resolve();
    });
    const leaving = container.querySelector('[aria-hidden="true"][inert]');
    assert.ok(leaving, "outgoing layer");
    assert.equal(leaving.textContent, "Running");
    assert.match(container.textContent, /Done/);
  });

  test("the badge width glides from the old label to the new one on the enter timing", { skip }, async () => {
    const calls = [];
    const proto = window.HTMLElement.prototype;
    const originalAnimate = window.Element.prototype.animate;
    const originalRect = proto.getBoundingClientRect;
    // Width follows the label shown (the outgoing layer takes no width): 10px per character.
    proto.getBoundingClientRect = function () {
      const live = [...this.childNodes].map((n) => (n.querySelector ? n.querySelector(":scope > span:not([inert])") ?? n : n));
      const text = live.map((n) => n.textContent).join("");
      return { width: text.length * 10, height: 20, top: 0, left: 0, right: 0, bottom: 0 };
    };
    window.Element.prototype.animate = function (keyframes, options) {
      calls.push({ keyframes, options });
      return { playState: "running", cancel() {} };
    };
    const container = document.createElement("div");
    container.style.setProperty("--motion-enter-duration", "500ms");
    container.style.setProperty("--motion-enter-easing", "cubic-bezier(0.32, 0.72, 0, 1)");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    try {
      await act(async () => root.render(h(Badge, { tone: "success" }, "Complete")));
      await act(async () => root.render(h(Badge, { tone: "danger" }, "Failed")));
      await act(async () => {
        await Promise.resolve();
      });
      assert.equal(calls.length, 1, "one width glide");
      assert.deepEqual(calls[0].keyframes, [{ width: "80px" }, { width: "60px" }]);
      assert.equal(calls[0].options.duration, 500);
      assert.equal(calls[0].options.easing, "cubic-bezier(0.32, 0.72, 0, 1)");
    } finally {
      window.Element.prototype.animate = originalAnimate;
      proto.getBoundingClientRect = originalRect;
    }
  });

  test("reduced motion (enter timing 0): the label swaps with no width glide", { skip }, async () => {
    const calls = [];
    const originalAnimate = window.Element.prototype.animate;
    window.Element.prototype.animate = function () {
      calls.push(1);
      return { playState: "running", cancel() {} };
    };
    const container = document.createElement("div");
    container.style.setProperty("--motion-enter-duration", "0ms");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    try {
      await act(async () => root.render(h(Badge, { tone: "info" }, "Running")));
      await act(async () => root.render(h(Badge, { tone: "success" }, "Complete")));
      await act(async () => {
        await Promise.resolve();
      });
      assert.equal(calls.length, 0);
    } finally {
      window.Element.prototype.animate = originalAnimate;
    }
  });

  test("a non-text badge never wraps", { skip }, async () => {
    const container = await mount(h(Badge, null, h("b", null, "x")));
    assert.equal(container.querySelector("[data-swapping]"), null);
    assert.equal(container.querySelector('[aria-hidden="true"][inert]'), null);
  });
});

/** Waits out a useExit timer (the test sets --motion-exit-duration to 60ms). */
const waitForExit = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 120));
  });

describe("Exit motion", () => {
  test("ToolCallCard: closing keeps the panel for its exit (inert, exit class), then removes it", { skip }, async () => {
    const container = await mount(h(ToolCallCard, { name: "stripe.charges.list", status: "done", args: { limit: 3 }, result: "3 charges", defaultExpanded: true }));
    const button = container.querySelector("button[aria-expanded]");
    const panelId = button.getAttribute("aria-controls");
    await act(async () => button.click());
    assert.equal(button.getAttribute("aria-expanded"), "false");
    const leaving = document.getElementById(panelId);
    assert.ok(leaving, "panel stays while it exits");
    assert.ok(leaving.hasAttribute("inert"));
    assert.match(leaving.className, /_glideClosing_/);
    assert.match(leaving.querySelector('[class*="_body_"]').className, /_exit_/);
    await waitForExit();
    assert.equal(document.getElementById(panelId), null, "gone once the exit ends");
  });

  test("ToolCallCard: reopening during the exit keeps the panel", { skip }, async () => {
    const container = await mount(h(ToolCallCard, { name: "x", status: "done", result: "ok", defaultExpanded: true }));
    const button = container.querySelector("button[aria-expanded]");
    const panelId = button.getAttribute("aria-controls");
    await act(async () => button.click());
    await act(async () => button.click());
    await waitForExit();
    const panel = document.getElementById(panelId);
    assert.ok(panel);
    assert.doesNotMatch(panel.className, /_glideClosing_/);
  });
});
