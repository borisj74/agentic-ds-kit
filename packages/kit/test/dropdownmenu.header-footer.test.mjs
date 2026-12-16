/**
 * DropdownMenu header, footer, switch items, stay-open toggles and the avatar / account triggers.
 * Uses jsdom (kit devDependency). Runs against the built kit (dist); `npm test` builds first.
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

afterEach(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
});

after(() => {
  if (skip) return;
  dom.window.close();
});

async function render(props) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(kit.DropdownMenu, props)));
  return container;
}

async function openWith(props) {
  const container = await render(props);
  const trigger = container.querySelector("[aria-haspopup='menu']");
  await act(async () => trigger.click());
  return { container, trigger, menu: document.querySelector("[role='menu']") };
}

const groups = [
  {
    items: [
      { id: "profile", label: "Profile", icon: "User" },
      { id: "compact", label: "Compact mode", switch: true, selected: true },
      { id: "beta", label: "Beta features", checkbox: true, selected: false },
    ],
  },
];

describe("DropdownMenu toggles", { skip }, () => {
  test("a switch item is menuitemcheckbox with aria-checked and an inert, hidden Switch", async () => {
    const { menu } = await openWith({ trigger: "View", groups });
    const item = menu.querySelector("[data-id='compact']");
    assert.equal(item.getAttribute("role"), "menuitemcheckbox");
    assert.equal(item.getAttribute("aria-checked"), "true");
    const visual = item.querySelector("[role='switch']");
    assert.ok(visual, "kit Switch rendered");
    assert.ok(visual.closest("[aria-hidden]"), "Switch is aria-hidden");
    assert.equal(menu.querySelectorAll("[role='switch']:not([aria-hidden] *)").length, 0);
    assert.equal(item.tagName, "DIV", "row is not a button, so the Switch button is not nested in one");
    assert.equal(menu.querySelectorAll("button button").length, 0);
  });

  test("Enter and Space toggle a switch row", async () => {
    const picked = [];
    const { menu } = await openWith({ trigger: "View", groups, onSelect: (id) => picked.push(id) });
    const item = menu.querySelector("[data-id='compact']");
    await act(async () => item.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    await act(async () => item.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true })));
    assert.deepEqual(picked, ["compact", "compact"]);
    assert.ok(document.querySelector("[role='menu']"), "still open");
  });

  test("switch and checkbox items keep the menu open; a plain item closes it", async () => {
    const picked = [];
    const { trigger } = await openWith({ trigger: "View", groups, onSelect: (id) => picked.push(id) });
    await act(async () => document.querySelector("[data-id='compact']").click());
    assert.ok(document.querySelector("[role='menu']"), "open after switch");
    await act(async () => document.querySelector("[data-id='beta']").click());
    assert.ok(document.querySelector("[role='menu']"), "open after checkbox");
    await act(async () => document.querySelector("[data-id='profile']").click());
    assert.equal(document.querySelector("[role='menu']")?.outerHTML ?? null, null, "closed after action");
    assert.deepEqual(picked, ["compact", "beta", "profile"]);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  });
});

describe("DropdownMenu header and footer", { skip }, () => {
  const props = {
    trigger: "Account",
    header: {
      name: "Olivia Rhye",
      secondary: "olivia@acme.example",
      avatar: { presence: "online" },
      badge: "Pro",
    },
    footer: { action: { id: "signout", label: "Sign out", icon: "LogOut" }, meta: "v4.2.0" },
    groups: [{ items: [{ id: "settings", label: "Settings" }] }],
  };

  test("header and meta sit outside the menu list and describe it", async () => {
    const { menu } = await openWith(props);
    const ids = (menu.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    assert.equal(ids.length, 2);
    const [header, meta] = ids.map((id) => document.getElementById(id));
    assert.ok(header && !menu.contains(header), "header outside role=menu");
    assert.match(header.textContent, /Olivia Rhye/);
    assert.match(header.textContent, /olivia@acme\.example/);
    assert.match(header.textContent, /Online/);
    assert.ok(meta && !menu.contains(meta), "meta outside role=menu");
    assert.equal(meta.textContent, "v4.2.0");
  });

  test("the footer action is the last menuitem; End reaches it and choosing it closes", async () => {
    const picked = [];
    const { menu } = await openWith({ ...props, onSelect: (id) => picked.push(id) });
    const items = [...menu.querySelectorAll("[role='menuitem']")];
    const action = items[items.length - 1];
    assert.equal(action.dataset.id, "signout");
    assert.equal(action.tagName, "BUTTON");
    await act(async () => {
      menu.querySelector("[data-id='settings']").dispatchEvent(
        new KeyboardEvent("keydown", { key: "End", bubbles: true }),
      );
    });
    assert.ok(document.activeElement === action);
    await act(async () => action.click());
    assert.deepEqual(picked, ["signout"]);
    assert.equal(document.querySelector("[role='menu']")?.outerHTML ?? null, null);
  });

  test("without header or meta the panel itself is the menu", async () => {
    const { menu } = await openWith({
      trigger: "More",
      footer: { action: { id: "signout", label: "Sign out" } },
      groups: [{ items: [{ id: "a", label: "A" }] }],
    });
    assert.equal(menu.getAttribute("aria-describedby"), null);
    assert.ok(menu.querySelector("[data-id='signout'][role='menuitem']"));
  });
});

describe("DropdownMenu account triggers", { skip }, () => {
  const account = { name: "Olivia Rhye", secondary: "olivia@acme.example", presence: "away" };

  test("avatar trigger is named by the person and the presence word, and aligns to the end", async () => {
    const { trigger, menu } = await openWith({ triggerStyle: "avatar", triggerAccount: account, groups });
    assert.equal(trigger.getAttribute("aria-label"), "Olivia Rhye, Away");
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.ok(trigger.querySelector("[aria-hidden]"), "Avatar is aria-hidden");
    assert.equal(menu.style.left, "auto", "align end");
  });

  test("account trigger shows name and secondary line with a hidden presence word", async () => {
    const container = await render({ triggerStyle: "account", triggerAccount: account, groups });
    const trigger = container.querySelector("[aria-haspopup='menu']");
    assert.match(trigger.textContent, /Olivia Rhye, Away/);
    assert.match(trigger.textContent, /olivia@acme\.example/);
  });
});

describe("DropdownMenu danger items", { skip }, () => {
  test("warns once when a danger item has no icon", async () => {
    const original = console.warn;
    const warnings = [];
    console.warn = (message) => warnings.push(String(message));
    try {
      await render({ trigger: "More", groups: [{ items: [{ id: "del", label: "Delete forever", danger: true }] }] });
      await render({ trigger: "More", groups: [{ items: [{ id: "del", label: "Delete forever", danger: true }] }] });
    } finally {
      console.warn = original;
    }
    assert.equal(warnings.filter((w) => w.includes("Delete forever")).length, 1);
  });
});
