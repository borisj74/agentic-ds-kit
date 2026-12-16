/**
 * ListView item.logo and item.detail. SSR checks the logo tile, the chevron and the closed panel, and that rows
 * without either render as before; jsdom drives the chevron, the keyboard, clicks inside the panel, controlled
 * expanded and drill rows with detail. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let React;
let h;
let act;
let renderToStaticMarkup;
let createRoot;
let ListView;
let dom;
const mounted = [];

before(async () => {
  React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ListView } = await import("../dist/ui/ListView/ListView.js"));
  if (skip) return;
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  for (const [key, value] of Object.entries({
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
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
  })) {
    if (key === "window") value.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = await import("react-dom/client"));
});

async function unmountAll() {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  if (globalThis.document) document.body.innerHTML = "";
}

afterEach(async () => {
  if (!skip) await unmountAll();
});

after(async () => {
  if (skip) return;
  await unmountAll();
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

const mark = () => h("svg", { viewBox: "0 0 20 20", "data-mark": "stripe" }, h("rect", { width: 20, height: 20 }));
const detail = (name) => h("div", null, h("p", null, `${name} settings`), h("button", { type: "button" }, `Save ${name}`));

const APPS = () => [
  { id: "stripe", primary: "Stripe", secondary: "Payments", logo: mark(), badge: "Connected", detail: detail("Stripe") },
  { id: "slack", primary: "Slack", secondary: "Alerts", logo: mark(), initials: "SL", detail: detail("Slack") },
  { id: "plain", primary: "Plain row", secondary: "No detail" },
];

describe("ListView logo and detail: markup", () => {
  test("logo renders on an aria-hidden tile and wins over the avatar", () => {
    const html = renderToStaticMarkup(h(ListView, { label: "Apps", items: APPS() }));
    assert.match(html, /<span class="[^"]*leading[^"]*logoSlot[^"]*" aria-hidden="true"><span class="[^"]*logoTile[^"]*"><svg[^>]*data-mark="stripe"/);
    assert.doesNotMatch(html.slice(html.indexOf('aria-label="Slack'), html.indexOf("Slack settings")), />SL</, "logo wins over initials");
  });

  test("a row with detail gets a named chevron with aria-expanded and aria-controls, and a closed inert region", () => {
    const html = renderToStaticMarkup(h(ListView, { label: "Apps", items: APPS() }));
    const button = html.match(/<button[^>]*aria-label="Stripe details"[^>]*>/)?.[0];
    assert.ok(button, "chevron is named {primary} details");
    assert.match(button, /aria-expanded="false"/);
    const controls = button.match(/aria-controls="([^"]+)"/)[1];
    const region = html.match(new RegExp(`<div id="${controls}"[^>]*>`))?.[0];
    assert.ok(region, "aria-controls names the panel");
    assert.match(region, /role="region"/);
    assert.match(region, /aria-label="Stripe details"/);
    assert.match(region, /inert=""/);
    assert.match(region, /data-lead="logo"/);
  });

  test("defaultExpanded opens a panel: no inert, chevron expanded, head marked", () => {
    const html = renderToStaticMarkup(h(ListView, { label: "Apps", items: APPS(), defaultExpanded: ["stripe"] }));
    assert.match(html.match(/<button[^>]*aria-label="Stripe details"[^>]*>/)[0], /aria-expanded="true"/);
    assert.doesNotMatch(html.match(/<div id="[^"]*-stripe-detail"[^>]*>/)[0], /inert/);
    assert.match(html, /data-expanded="true"/);
    assert.match(html.match(/<button[^>]*aria-label="Slack details"[^>]*>/)[0], /aria-expanded="false"/);
  });

  test("rows without logo or detail render as before: no chevron, region, tile or expanded mark", () => {
    const items = [
      { id: "a", primary: "Ana", secondary: "Owner", name: "Ana Ruiz" },
      { id: "b", primary: "Invoice", icon: "FileText", meta: "2h ago" },
    ];
    const html = renderToStaticMarkup(h(ListView, { label: "People", items }));
    assert.doesNotMatch(html, /details"|role="region"|logoTile|data-expanded|aria-expanded|data-lead/);
  });

  test("drill without expanded renders as before: no panel, no expand chevron", () => {
    const html = renderToStaticMarkup(h(ListView, { label: "Apps", items: APPS(), interaction: "drill" }));
    assert.doesNotMatch(html, /role="region"|aria-label="Stripe details"/);
  });

  test("drill with expanded: the panel shows open under its row, the drill chevron stays, no expand chevron", () => {
    const html = renderToStaticMarkup(h(ListView, { label: "Apps", items: APPS(), interaction: "drill", expanded: ["stripe"] }));
    const region = html.match(/<div id="[^"]*-stripe-detail"[^>]*>/)?.[0];
    assert.ok(region, "Stripe panel renders");
    assert.match(region, /role="region"/);
    assert.doesNotMatch(region, /inert/);
    assert.ok(html.includes("Stripe settings"));
    assert.ok(!html.includes("Slack settings"), "rows not in expanded keep no panel");
    assert.doesNotMatch(html, /<button[^>]*aria-label="Stripe details"/);
    assert.match(html, /<span class="[^"]*chevron[^"]*" aria-hidden="true">/, "the drill chevron stays");
  });
});

const rows = () => Array.from(document.querySelectorAll("[role=listitem], [role=option]"));
const chevron = (name) => document.querySelector(`button[aria-label="${name} details"]`);
const panel = (name) => document.querySelector(`[role=region][aria-label="${name} details"]`);
const key = async (el, k) =>
  act(async () => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 5));
  });

describe("ListView detail: behaviour", { skip }, () => {
  test("the chevron opens and closes the panel and reports the open ids", async () => {
    const calls = [];
    await mount(h(ListView, { label: "Apps", items: APPS(), onExpandedChange: (ids) => calls.push(ids) }));
    await act(async () => chevron("Stripe").click());
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "true");
    assert.equal(panel("Stripe").hasAttribute("inert"), false);
    await act(async () => chevron("Slack").click());
    await act(async () => chevron("Stripe").click());
    assert.equal(panel("Stripe").hasAttribute("inert"), true);
    assert.deepEqual(calls, [["stripe"], ["stripe", "slack"], ["slack"]]);
  });

  test("Enter and Space toggle, ArrowRight opens and ArrowLeft closes on the focused row", async () => {
    await mount(h(ListView, { label: "Apps", items: APPS() }));
    const [stripe] = rows();
    await act(async () => stripe.focus());
    await key(stripe, "Enter");
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "true");
    await key(stripe, " ");
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "false");
    await key(stripe, "ArrowRight");
    await key(stripe, "ArrowRight");
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "true");
    await key(stripe, "ArrowLeft");
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "false");
    await key(stripe, "ArrowDown");
    assert.ok(document.activeElement === rows()[1], "Up/Down still move between rows");
  });

  test("clicking the row head toggles; clicks and keys inside the panel do not", async () => {
    await mount(h(ListView, { label: "Apps", items: APPS(), defaultExpanded: ["stripe"] }));
    const inside = panel("Stripe").querySelector("button");
    await act(async () => inside.click());
    await act(async () => panel("Stripe").querySelector("p").click());
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "true");
    await act(async () => inside.focus());
    await key(inside, "Enter");
    await key(inside, "ArrowLeft");
    await key(inside, "ArrowDown");
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "true");
    assert.ok(document.activeElement === inside);
    await act(async () => rows()[0].querySelector("[class*=primary]").click());
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "false");
  });

  test("the focused row's chevron is in the tab order, other rows' are not", async () => {
    await mount(h(ListView, { label: "Apps", items: APPS() }));
    assert.equal(chevron("Stripe").tabIndex, 0);
    assert.equal(chevron("Slack").tabIndex, -1);
    await act(async () => rows()[1].focus());
    assert.equal(chevron("Stripe").tabIndex, -1);
    assert.equal(chevron("Slack").tabIndex, 0);
  });

  test("with selection, Space selects and Enter toggles; clicking the row selects, not toggles", async () => {
    const selected = [];
    await mount(h(ListView, { label: "Apps", items: APPS(), selection: "single", onSelectedChange: (ids) => selected.push(ids) }));
    const [stripe] = rows();
    await act(async () => stripe.focus());
    await key(stripe, " ");
    assert.deepEqual(selected.at(-1), ["stripe"]);
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "false");
    await key(stripe, "Enter");
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "true");
    await act(async () => rows()[1].querySelector("[class*=primary]").click());
    assert.deepEqual(selected.at(-1), ["slack"]);
    assert.equal(chevron("Slack").getAttribute("aria-expanded"), "false");
  });

  test("drill with expanded: the row opens with onOpen, a click in the panel does not, and nothing warns", async () => {
    const opened = [];
    const warn = console.warn;
    const warnings = [];
    console.warn = (...args) => warnings.push(args.join(" "));
    try {
      await mount(h(ListView, { label: "Apps", items: APPS(), interaction: "drill", expanded: ["stripe"], onOpen: (id) => opened.push(id) }));
    } finally {
      console.warn = warn;
    }
    assert.equal(warnings.filter((line) => line.includes("item.detail")).length, 0);
    assert.ok(panel("Stripe"), "panel shows");
    await act(async () => panel("Stripe").querySelector("button").click());
    assert.deepEqual(opened, [], "a click in the panel belongs to its content");
    await act(async () => rows()[0].querySelector("button").click());
    assert.deepEqual(opened, ["stripe"], "the row body still drills");
    await key(rows()[1], "Enter");
    assert.deepEqual(opened, ["stripe", "slack"]);
  });

  test("controlled expanded follows the prop only", async () => {
    const calls = [];
    await mount(h(ListView, { label: "Apps", items: APPS(), expanded: [], onExpandedChange: (ids) => calls.push(ids) }));
    await act(async () => chevron("Stripe").click());
    assert.deepEqual(calls, [["stripe"]]);
    assert.equal(chevron("Stripe").getAttribute("aria-expanded"), "false", "stays closed until the prop changes");
  });
});
