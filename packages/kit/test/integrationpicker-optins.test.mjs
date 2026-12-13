/**
 * IntegrationPicker opt-ins: item.logo, flush, headerLayout "inline", narrowLayout "list" (category Select,
 * divided rows) and narrowLimit (Show n more). Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit). CSS imports are stubbed so components render on the server.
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


const items = [
  { id: "paypal", name: "PayPal", description: "Adds a PayPal button", category: "Payments", status: "available", tag: "Popular" },
  { id: "salesforce", name: "Salesforce", description: "Draft invoices", category: "Sales", status: "available" },
  { id: "twilio", name: "Twilio", description: "Texts reminders", category: "Messaging", status: "available" },
  { id: "teams", name: "Microsoft Teams", description: "Posts alerts", category: "Messaging", status: "available" },
  { id: "auth0", name: "Auth0", description: "Single sign-on", category: "Identity", status: "available" },
  { id: "discord", name: "Discord", description: "Posts alerts", category: "Messaging", status: "comingSoon" },
];

let React;
let h;
let act;
let render;
let createRoot;
let dom;
let IntegrationPicker;
/** What getBoundingClientRect reports for every element: the picker's own width. */
let width = 1200;
const mounted = [];

before(async () => {
  React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  if (!skip) {
    dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
    const { window } = dom;
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    window.HTMLElement.prototype.getBoundingClientRect = () => ({ width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0 });
    window.requestAnimationFrame = (run) => setTimeout(run, 0);
    for (const [key, value] of Object.entries({
      window,
      document: window.document,
      navigator: window.navigator,
      HTMLElement: window.HTMLElement,
      Node: window.Node,
      Element: window.Element,
      Event: window.Event,
      MouseEvent: window.MouseEvent,
      KeyboardEvent: window.KeyboardEvent,
      MutationObserver: window.MutationObserver,
      HTMLInputElement: window.HTMLInputElement,
      ResizeObserver: window.ResizeObserver,
      requestAnimationFrame: window.requestAnimationFrame,
      getComputedStyle: window.getComputedStyle.bind(window),
    })) {
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    ({ createRoot } = await import("react-dom/client"));
  }
  ({ IntegrationPicker } = await import("../dist/ui/IntegrationPicker/IntegrationPicker.js"));
});

afterEach(async () => {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  globalThis.document?.body.replaceChildren();
});

after(() => dom?.window.close());

const withLogos = () => items.map((item) => (item.id === "auth0" ? item : { ...item, logo: h("svg", { "data-mark": item.id }) }));
const ssr = (props = {}) => render(h(IntegrationPicker, { items: withLogos(), title: "Add an app", onConnect() {}, ...props }));

async function mount(props = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(IntegrationPicker, { items: withLogos(), title: "Add an app", onConnect() {}, ...props })));
  return container;
}

const buttonIn = (root, name) => [...root.querySelectorAll("button")].find((b) => b.textContent.trim() === name);

describe("IntegrationPicker opt-ins (render)", () => {
  test("item.logo sits on the tile's logo tile, aria-hidden; an item without one keeps its icon", () => {
    const html = ssr();
    assert.match(html, /<span class="[^"]*logo[^"]*logoMark[^"]*" aria-hidden="true"><svg data-mark="paypal"/);
    assert.equal((html.match(/data-mark=/g) ?? []).length, 5);
    assert.match(html, /<span class="[^"]*logo[^"]*" aria-hidden="true"><svg[^>]*lucide/, "Auth0 keeps its Lucide icon");
  });

  test("flush drops the card; headerLayout inline puts the title, search and categories in one toolbar", () => {
    assert.match(ssr({ flush: true }), /<section[^>]*class="[^"]*card[^"]*flush/);
    assert.doesNotMatch(ssr(), /class="[^"]*flush/, "off by default");
    const inline = ssr({ headerLayout: "inline", note: "5 available · 1 coming soon" });
    assert.match(inline, /class="[^"]*toolbar[^"]*toolbarInline[^"]*"><header[^>]*><h3[^>]*>Add an app<\/h3><span[^>]*>5 available · 1 coming soon</);
    assert.match(inline, /placeholder="Search add an app"/);
    assert.match(inline, /role="radiogroup"/, "SegmentedControl while wide");
  });

  test("narrowLayout list renders the wide grid on the server (the picker reads its own width once mounted)", () => {
    const html = ssr({ narrowLayout: "list", narrowLimit: 3 });
    assert.doesNotMatch(html, /Show \d+ more/);
    assert.match(html, /role="radiogroup"/);
    assert.equal((html.match(/<li /g) ?? []).length, 6);
  });
});

describe("IntegrationPicker opt-ins (narrow list)", { skip }, () => {
  test("wide: tiles and the SegmentedControl, no Show more", async () => {
    width = 1200;
    const root = await mount({ narrowLayout: "list", narrowLimit: 3 });
    assert.ok(root.querySelector('[role="radiogroup"]'));
    assert.equal(root.querySelectorAll("li").length, 6);
    assert.equal(buttonIn(root, "Show 3 more"), undefined);
  });

  test("under 40rem: a category Select, divided rows with the category, narrowLimit rows and Show n more", async () => {
    width = 390;
    const root = await mount({ narrowLayout: "list", narrowLimit: 3, flush: true });
    assert.ok(root.querySelector('[role="radiogroup"]') === null, "no SegmentedControl");
    const select = root.querySelector('button[aria-label="Category"]');
    assert.ok(select, "a labelled kit Select");
    assert.match(select.textContent, /All categories/);
    const rows = root.querySelectorAll("li");
    assert.equal(rows.length, 3);
    assert.match(rows[0].textContent, /PayPal/);
    assert.match(rows[0].textContent, /Payments/);
    assert.doesNotMatch(rows[0].textContent, /Adds a PayPal button/, "rows show the category, not the description");
    assert.doesNotMatch(rows[0].textContent, /Not connected/, "Connect says it");
    const more = buttonIn(root, "Show 3 more");
    assert.ok(more);
    await act(async () => more.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
    assert.equal(root.querySelectorAll("li").length, 6);
    assert.equal(buttonIn(root, "Show 3 more"), undefined);
    const fourth = root.querySelectorAll("li")[3];
    assert.ok(fourth.contains(document.activeElement), "focus moves to the first revealed row");
    assert.match(root.querySelectorAll("li")[5].textContent, /Coming soon/);
    width = 1200;
  });

  test("without narrowLimit every row shows; grid layout ignores the width", async () => {
    width = 390;
    let root = await mount({ narrowLayout: "list" });
    assert.equal(root.querySelectorAll("li").length, 6);
    assert.equal(buttonIn(root, "Show 3 more"), undefined);
    root = await mount({ narrowLimit: 3 });
    assert.ok(root.querySelector('[role="radiogroup"]'), "grid keeps the SegmentedControl");
    width = 1200;
  });
});
