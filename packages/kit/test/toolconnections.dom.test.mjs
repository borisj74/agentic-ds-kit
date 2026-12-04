/**
 * ToolConnections in a DOM: picking a permission calls back and, once passed back in, glows the row
 * and is announced; Test and Reconnect results are announced (and only those); the action Button
 * keeps focus across the Reconnect to Test swap; the tools toggle folds the panel.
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
let ToolConnections;
const mounted = [];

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
  ({ ToolConnections } = await import("../dist/ui/ToolConnections/ToolConnections.js"));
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

const make = (status = "connected", permission = "ask", extra = {}) => [
  { id: "gmail", name: "Gmail", status, tools: [{ id: "send", name: "Send email", permission }], ...extra },
];
const live = (container) => container.querySelector("[aria-live]").textContent;
const button = (container, text) => Array.from(container.querySelectorAll("button")).find((b) => b.textContent.trim() === text);
const click = (el) => act(async () => el.click());

describe("ToolConnections (DOM)", { skip }, () => {
  test("picking Allow calls back; passing it in glows the row once and announces it", async () => {
    const calls = [];
    const base = { onPermissionChange: (...args) => calls.push(args), onTest() {}, onReconnect() {} };
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: make() }));
    assert.equal(live(container), "");
    const allow = container.querySelector('[role="radiogroup"][aria-label="Gmail Send email"] [role="radio"]:last-child');
    await click(allow);
    assert.deepEqual(calls, [["gmail", "send", "allow"]]);
    await rerender(h(ToolConnections, { ...base, connections: make("connected", "allow") }));
    assert.equal(live(container), "Gmail Send email: Allow");
    assert.ok(container.querySelector('li[data-changed][data-permission="allow"]'));
  });

  test("a test that passes draws and announces; a test that fails announces the reason", async () => {
    const base = { onPermissionChange() {}, onTest() {}, onReconnect() {} };
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: make() }));
    await click(button(container, "Test"));
    await rerender(h(ToolConnections, { ...base, connections: make("testing") }));
    assert.equal(live(container), "", "testing itself is not announced");
    await rerender(h(ToolConnections, { ...base, connections: make("connected") }));
    assert.equal(live(container), "Gmail: test passed");
    assert.ok(container.querySelector("li[data-passed]"));
    await rerender(h(ToolConnections, { ...base, connections: make("testing") }));
    await rerender(h(ToolConnections, { ...base, connections: make("error", "ask", { error: "Token expired" }) }));
    assert.equal(live(container), "Gmail: test failed. Token expired");
    assert.ok(button(container, "Reconnect"));
    assert.equal(container.querySelector('[role="radiogroup"]').getAttribute("aria-disabled"), "true");
  });

  test("Reconnect keeps focus on the same Button, announces, and the tools rise back in", async () => {
    let asked = null;
    const base = { onPermissionChange() {}, onTest() {}, onReconnect: (id) => (asked = id) };
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: make("error", "ask", { error: "Token expired" }) }));
    const action = button(container, "Reconnect");
    action.focus();
    await click(action);
    assert.equal(asked, "gmail");
    await rerender(h(ToolConnections, { ...base, connections: make("testing") }));
    await rerender(h(ToolConnections, { ...base, connections: make("connected") }));
    assert.equal(live(container), "Gmail: reconnected");
    assert.ok(document.activeElement === action, "focus stays on the action");
    assert.equal(action.textContent.trim(), "Test");
    assert.ok(container.querySelector("li[data-risen]"));
  });

  test("the tools toggle folds the panel and makes it inert", async () => {
    const { container } = await mount(h(ToolConnections, { connections: make(), onPermissionChange() {}, onTest() {}, onReconnect() {} }));
    const toggle = button(container, "1 tool");
    const panel = document.getElementById(toggle.getAttribute("aria-controls"));
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    await click(toggle);
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.ok(panel.hasAttribute("inert"));
  });
});
