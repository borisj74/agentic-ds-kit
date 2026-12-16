/**
 * SideNav refresh: text badges render as kit Badge, the account shows presence, and the
 * rail-subnav variant (icon rail + SideNav.SubNav column) with its keyboard model.
 * Uses jsdom (kit devDependency) for a DOM. Runs against the built kit (dist); `npm test` builds first.
 * CSS imports are stubbed.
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

// data-nistha="<contract id>" on kit roots, so the tests can find the Badge and Avatar.
process.env.NEXT_PUBLIC_NISTHA_INSPECT = "1";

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
let SideNav;
let Drawer;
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
  ({ SideNav } = await import("../dist/ui/SideNav/SideNav.js"));
  ({ Drawer } = await import("../dist/ui/Drawer/Drawer.js"));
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

async function render(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return container;
}

async function press(key) {
  const target = document.activeElement ?? document.body;
  await act(async () => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

async function flushFrames() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

const ITEMS = [
  { id: "home", label: "Home", icon: "House", href: "#home" },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "ChartBar",
    items: [
      { id: "overview", label: "Overview", href: "#overview", active: true },
      { id: "notifications", label: "Notifications", href: "#notifications", badge: "10" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    icon: "Folder",
    items: [{ id: "launch", label: "Launch", href: "#launch" }],
  },
];

function rowNamed(container, name) {
  return Array.from(container.querySelectorAll("a, button")).find((node) => node.textContent.trim().startsWith(name));
}

describe("SideNav badges and account", { skip }, () => {
  test("a text badge renders as a kit Badge; digits stay a plain count", async () => {
    const container = await render(
      h(SideNav, {
        title: "Acme",
        items: [
          { id: "support", label: "Support", icon: "LifeBuoy", href: "#s", badge: "Online" },
          { id: "tasks", label: "Tasks", icon: "Check", href: "#t", badge: "8" },
        ],
      }),
    );
    const badge = container.querySelector('[data-nistha="badge"]');
    assert.ok(badge, "Support row has a kit Badge");
    assert.equal(badge.textContent.trim(), "Online");
    assert.ok(rowNamed(container, "Support").contains(badge));
    assert.equal(container.querySelectorAll('[data-nistha="badge"]').length, 1, "the count is not a Badge");
  });

  test("account presence joins the name for screen readers and marks the avatar", async () => {
    const container = await render(
      h(SideNav, {
        title: "Acme",
        items: ITEMS.slice(0, 1),
        account: { name: "Olivia Rhye", secondary: "olivia@acme.example", presence: "online" },
      }),
    );
    const avatar = container.querySelector('[data-nistha="avatar"]');
    assert.match(avatar.getAttribute("aria-label") ?? "", /Olivia Rhye, Online/);
    assert.match(container.textContent, /Olivia Rhye, Online/);
  });
});

describe("SideNav variant rail-subnav", { skip }, () => {
  test("the rail has no Toggle, the mark is not a control, and the current section fills the column", async () => {
    const container = await render(h(SideNav, { title: "Acme", variant: "rail-subnav", items: ITEMS }));
    const navs = container.querySelectorAll("nav");
    assert.equal(navs.length, 2, "rail nav and sub-nav column");
    assert.equal(container.querySelector('button[aria-label="Close"], button[aria-label="Open"]')?.outerHTML ?? null, null);

    const subnav = navs[1];
    const dashboard = rowNamed(container, "Dashboard");
    assert.equal(dashboard.getAttribute("aria-expanded"), "true");
    assert.equal(dashboard.getAttribute("aria-controls"), subnav.id);
    assert.equal(dashboard.getAttribute("aria-current"), "true");

    const captionId = subnav.getAttribute("aria-labelledby");
    assert.equal(document.getElementById(captionId)?.textContent, "Dashboard");
    const overview = rowNamed(subnav, "Overview");
    assert.equal(overview.getAttribute("aria-current"), "page");
    assert.ok(rowNamed(subnav, "Notifications"));
  });

  test("picking another parent swaps the column; picking it again empties it", async () => {
    const container = await render(h(SideNav, { title: "Acme", variant: "rail-subnav", items: ITEMS }));
    const subnav = container.querySelectorAll("nav")[1];
    const projects = rowNamed(container, "Projects");
    await act(async () => projects.click());
    assert.equal(projects.getAttribute("aria-expanded"), "true");
    assert.equal(rowNamed(container, "Dashboard").getAttribute("aria-expanded"), "false");
    assert.ok(rowNamed(subnav, "Launch"));
    assert.equal(rowNamed(subnav, "Overview"), undefined);

    await act(async () => projects.click());
    assert.equal(projects.getAttribute("aria-expanded"), "false");
    assert.equal(subnav.firstElementChild.children.length, 0, "the column body is empty");
  });

  test("Right moves into the column, Up and Down stay in it, Left returns to the parent", async () => {
    const container = await render(h(SideNav, { title: "Acme", variant: "rail-subnav", items: ITEMS }));
    const subnav = container.querySelectorAll("nav")[1];
    const dashboard = rowNamed(container, "Dashboard");
    dashboard.focus();
    await press("ArrowRight");
    await flushFrames();
    assert.ok(document.activeElement === rowNamed(subnav, "Overview"));

    await press("ArrowDown");
    assert.ok(document.activeElement === rowNamed(subnav, "Notifications"));
    await press("ArrowDown");
    assert.ok(document.activeElement === rowNamed(subnav, "Notifications"), "Down stops at the column's last row");

    await press("ArrowLeft");
    assert.ok(document.activeElement === dashboard);
    await press("ArrowDown");
    assert.ok(document.activeElement === rowNamed(container, "Projects"), "rail rows skip the column");
  });

  test("inside a Drawer it is one expanded column with disclosures", async () => {
    await render(
      h(Drawer, { open: true, title: "Navigation", side: "left", onClose: () => {} }, h(SideNav, {
        title: "Acme",
        showHeader: false,
        variant: "rail-subnav",
        items: ITEMS,
      })),
    );
    const dialog = document.querySelector('[role="dialog"]');
    assert.equal(dialog.querySelectorAll("nav").length, 1, "no sub-nav column in the Drawer");
    const dashboard = rowNamed(dialog, "Dashboard");
    assert.equal(dashboard.getAttribute("aria-expanded"), "true");
    assert.notEqual(dashboard.getAttribute("aria-controls"), null);
    assert.ok(rowNamed(dialog, "Overview"));
  });
});
