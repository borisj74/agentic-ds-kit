/**
 * DropdownMenu placement: a one-column menu stays inside the viewport sideways. An end-aligned
 * trigger near the left edge (a phone) shifts the panel right; a start-aligned trigger near the
 * right edge shifts it left; both keep an 8px margin. Uses jsdom (kit devDependency). Runs against
 * the built kit (dist); `npm test` builds first.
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
let kit = {};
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
    requestAnimationFrame: window.requestAnimationFrame.bind(window),
    cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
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
  kit.DropdownMenu = (await import("../dist/ui/DropdownMenu/DropdownMenu.js")).DropdownMenu;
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

const WIDTH = 390;
const PANEL = 216;

/** Fakes layout: a 40px trigger at `triggerLeft`, the panel PANEL wide and placed from its own style. */
function fakeLayout(triggerLeft) {
  const original = window.HTMLElement.prototype.getBoundingClientRect;
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.getAttribute("role") === "menu") {
      const left = this.style.left && this.style.left !== "auto"
        ? parseFloat(this.style.left)
        : WIDTH - parseFloat(this.style.right) - PANEL;
      return { top: 136, bottom: 296, left, right: left + PANEL, width: PANEL, height: 160, x: left, y: 136, toJSON() {} };
    }
    return { top: 100, bottom: 132, left: triggerLeft, right: triggerLeft + 40, width: 40, height: 32, x: triggerLeft, y: 100, toJSON() {} };
  };
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
  Object.defineProperty(window, "innerWidth", { configurable: true, value: WIDTH });
  return () => {
    window.HTMLElement.prototype.getBoundingClientRect = original;
  };
}

async function openMenu(align) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () =>
    root.render(
      h(kit.DropdownMenu, {
        ariaLabel: "More actions",
        iconStart: "Ellipsis",
        align,
        groups: [{ items: [{ id: "read", label: "Mark read" }, { id: "snooze", label: "Snooze until tomorrow" }] }],
      }),
    ),
  );
  const trigger = [...container.querySelectorAll('button[aria-label="More actions"]')].pop();
  await act(async () => trigger.click());
  return [...document.querySelectorAll('[role="menu"]')].pop();
}

describe("DropdownMenu stays inside the viewport sideways", { skip }, () => {
  test("end-aligned near the left edge shifts right to the 8px margin", async () => {
    const restore = fakeLayout(20);
    try {
      const panel = await openMenu("end");
      assert.ok(panel, "menu open");
      assert.equal(panel.style.left, "8px");
      assert.equal(panel.style.right, "auto");
    } finally {
      restore();
    }
  });

  test("start-aligned near the right edge shifts left to the 8px margin", async () => {
    const restore = fakeLayout(340);
    try {
      const panel = await openMenu("start");
      assert.ok(panel, "menu open");
      assert.equal(panel.style.left, `${WIDTH - 8 - PANEL}px`);
    } finally {
      restore();
    }
  });

  test("a menu with room keeps its place", async () => {
    const restore = fakeLayout(300);
    try {
      const panel = await openMenu("end");
      assert.ok(panel, "menu open");
      assert.equal(panel.style.right, `${WIDTH - 340}px`);
    } finally {
      restore();
    }
  });
});
