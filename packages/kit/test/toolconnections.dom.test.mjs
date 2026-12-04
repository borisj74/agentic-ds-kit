/**
 * ToolConnections in a DOM: picking a permission calls back and, once passed back in, is announced without any flash
 * and is announced; Test and Reconnect results are announced (and only those); the action Button
 * keeps focus across the Reconnect to Test swap. Test all, the footer line, Connect a tool, a
 * just-connected row and the option tooltips are covered too.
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
let SegmentedControl;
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
  ({ SegmentedControl } = await import("../dist/ui/SegmentedControl/SegmentedControl.js"));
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
  { id: "slack", name: "Slack", status, tools: [{ id: "post", name: "Post message", permission }], ...extra },
];
const live = (container) => container.querySelector("p[aria-live]").textContent;
const button = (container, text) => Array.from(container.querySelectorAll("button")).find((b) => b.textContent.trim() === text);
const click = (el) => act(async () => el.click());

describe("ToolConnections (DOM)", { skip }, () => {
  test("picking Allow calls back; passing it in announces it, with no row flash", async () => {
    const calls = [];
    const base = { onPermissionChange: (...args) => calls.push(args), onTest() {}, onReconnect() {} };
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: make() }));
    assert.equal(live(container), "");
    const allow = container.querySelectorAll('[role="radiogroup"][aria-label="Slack permission"] [role="radio"]')[2];
    await click(allow);
    assert.deepEqual(calls, [["slack", "post", "allow"]]);
    await rerender(h(ToolConnections, { ...base, connections: make("connected", "allow") }));
    assert.equal(live(container), "Slack Post message: Allow");
    assert.ok(container.querySelector('li[data-permission="allow"]'));
    assert.ok(container.querySelector("li [class*=glow], li[data-changed]") === null, "no glow on a permission change");
  });

  test("a check that passes announces; one that fails swaps the switch for Reconnect and shows the note", async () => {
    const base = { onPermissionChange() {}, onTest() {}, onReconnect() {} };
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: make() }));
    await rerender(h(ToolConnections, { ...base, connections: make("testing") }));
    assert.equal(live(container), "", "testing itself is not announced");
    assert.ok(container.querySelector('[role="radiogroup"]'), "the switch stays while testing");
    await rerender(h(ToolConnections, { ...base, connections: make("connected") }));
    assert.equal(live(container), "Slack: test passed");
    await rerender(h(ToolConnections, { ...base, connections: make("testing") }));
    await rerender(h(ToolConnections, { ...base, connections: make("error", "ask", { error: "Token expired" }) }));
    assert.equal(live(container), "Slack: test failed. Token expired");
    assert.ok(button(container, "Reconnect"));
    assert.ok(container.querySelector('[role="radiogroup"]') === null, "no switch");
    assert.match(container.textContent, /Token expired/);
  });

  test("Reconnect spins while it reconnects, then the switch comes back with focus, announced", async () => {
    let asked = null;
    const base = { onPermissionChange() {}, onTest() {}, onReconnect: (id) => (asked = id) };
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: make("error", "ask", { error: "Token expired" }) }));
    const action = button(container, "Reconnect");
    action.focus();
    await click(action);
    assert.equal(asked, "slack");
    await rerender(h(ToolConnections, { ...base, connections: make("testing") }));
    assert.equal(button(container, "Reconnect").getAttribute("aria-busy"), "true", "busy while reconnecting");
    await rerender(h(ToolConnections, { ...base, connections: make("connected") }));
    assert.equal(live(container), "Slack: reconnected");
    assert.ok(button(container, "Reconnect") === undefined, "Reconnect leaves");
    const checked = container.querySelector('[role="radio"][aria-checked="true"]');
    assert.ok(document.activeElement === checked, "focus moves to the switch");
    assert.ok(container.querySelector("li[data-risen]"));
  });

  test("Test all calls onTest() with no id; the footer counts the checks, then the healthy ones", async () => {
    const calls = [];
    const base = { onPermissionChange() {}, onTest: (...args) => calls.push(args), onReconnect() {} };
    const two = (status) => [
      ...make(status),
      { id: "notion", name: "Notion", status, tools: [{ id: "pages", name: "Pages", permission: "off" }] },
    ];
    const { container, rerender } = await mount(h(ToolConnections, { ...base, connections: two("connected") }));
    assert.doesNotMatch(container.textContent, /healthy|Testing \d/, "no footer line before a run");
    await click(button(container, "Test all"));
    assert.deepEqual(calls, [[]], "no id means test all");
    await rerender(h(ToolConnections, { ...base, testing: true, connections: two("testing") }));
    const busy = button(container, "Testing…");
    assert.equal(busy.getAttribute("aria-busy"), "true");
    assert.match(container.textContent, /Testing 1 connection(?!s)/, "Notion is off, so it is not counted");
    await rerender(h(ToolConnections, { ...base, testing: false, connections: two("connected") }));
    assert.ok(button(container, "Test all"));
    assert.match(container.textContent, /1 of 1 healthy/);
    assert.ok(container.querySelector("footer svg[aria-hidden]"), "a tick when all pass");
  });

  test("Connect a tool lists available tools; picking one calls onConnect; Escape returns focus", async () => {
    const calls = [];
    const base = { onPermissionChange() {}, onTest() {}, onReconnect() {} };
    const available = [{ id: "drive", name: "Google Drive", description: "Open docs and sheets" }];
    const { container, rerender } = await mount(
      h(ToolConnections, { ...base, connections: make(), available, onConnect: (id) => calls.push(id) }),
    );
    const trigger = button(container, "Connect a tool");
    assert.ok(trigger);
    trigger.focus();
    await click(trigger);
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.ok(document.activeElement === trigger, "focus back on the button");
    await click(trigger);
    const item = Array.from(document.querySelectorAll('[role="menuitem"]')).find((el) => /Google Drive/.test(el.textContent));
    assert.ok(item);
    await click(item);
    assert.deepEqual(calls, ["drive"]);
    const added = [...make(), { id: "drive", name: "Google Drive", status: "connected", tools: [{ id: "read", name: "Read", permission: "ask" }] }];
    await rerender(h(ToolConnections, { ...base, connections: added, available: [], onConnect() {} }));
    const row = container.querySelector("li[data-arrived]");
    assert.ok(row, "the new row arrives");
    assert.match(row.textContent, /Just connected/);
    assert.ok(button(container, "Connect a tool") === undefined, "no menu with nothing to add");
  });

  test("each permission option shows its hint on keyboard focus", async () => {
    const base = { onPermissionChange() {}, onTest() {}, onReconnect() {} };
    const { container } = await mount(h(ToolConnections, { ...base, connections: make() }));
    const ask = container.querySelector('[role="radio"][aria-checked="true"]');
    await act(async () => ask.focus());
    const tip = document.querySelector('[role="tooltip"]');
    assert.ok(tip);
    assert.match(tip.textContent, /Agent asks first/);
    assert.equal(ask.getAttribute("aria-describedby"), tip.id);
    assert.equal(container.querySelector('[role="radiogroup"]').getAttribute("aria-label"), "Slack permission");
  });
});

describe("SegmentedControl tooltip (DOM)", { skip }, () => {
  test("no tooltip: segments sit straight in the radio group, as before", async () => {
    const { container } = await mount(
      h(SegmentedControl, { ariaLabel: "Size", items: [{ value: "s", label: "S" }, { value: "m", label: "M" }] }),
    );
    const group = container.querySelector('[role="radiogroup"]');
    assert.equal(group.children.length, 2);
    assert.ok([...group.children].every((el) => el.getAttribute("role") === "radio"));
  });

  test("an item's tooltip opens on focus and keeps the radio group and roving focus", async () => {
    const { container } = await mount(
      h(SegmentedControl, {
        ariaLabel: "Size",
        defaultValue: "s",
        items: [{ value: "s", label: "S", tooltip: "Small" }, { value: "m", label: "M", tooltip: "Medium" }],
      }),
    );
    const radios = container.querySelectorAll('[role="radiogroup"] [role="radio"]');
    assert.equal(radios.length, 2);
    assert.deepEqual([...radios].map((r) => r.tabIndex), [0, -1]);
    await act(async () => radios[0].focus());
    assert.match(document.querySelector('[role="tooltip"]').textContent, /Small/);
    await act(async () => radios[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    assert.ok(document.activeElement === radios[1]);
    assert.equal(radios[1].getAttribute("aria-checked"), "true");
    assert.match(document.querySelector('[role="tooltip"]').textContent, /Medium/);
  });
});
