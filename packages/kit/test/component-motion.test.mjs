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
  })) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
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

  test("a non-text badge never wraps", { skip }, async () => {
    const container = await mount(h(Badge, null, h("b", null, "x")));
    assert.equal(container.querySelector("[data-swapping]"), null);
    assert.equal(container.querySelector('[aria-hidden="true"][inert]'), null);
  });
});

/** Lets a useExit timer run out (the exit token is empty without CSS, so it ends on the next tick). */
const waitForExit = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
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
