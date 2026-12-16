/**
 * IntegrationsPattern (connected apps first: a drill ListView of connected apps, then a flush IntegrationPicker
 * of the rest) and the IntegrationPicker pieces it uses (attention, meta, tag, columns 3) plus Drawer
 * fullScreenBelow. The pattern is copy-in
 * source (not in dist), so this transpiles it into a temp folder inside the kit and points its
 * ../../ui imports at the built kit (dist). `npm test` builds first.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, afterEach, before, describe, test } from "node:test";
import ts from "typescript";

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

const kitDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = mkdtempSync(join(kitDir, ".integrations-test-"));

let h;
let act;
let render;
let createRoot;
let dom;
let IntegrationsPattern;
let logic;
let data;
let narrow = false;
/** What getBoundingClientRect reports: the picker reads its own width for its narrow list. */
let width = 1200;
const mounted = [];
const dist = (path) => pathToFileURL(join(kitDir, `dist/ui/${path}.js`)).href;

/** A ui folder's public names: every built file in dist/ui/<name> but the CSS module maps. */
function shim(name) {
  const dir = join(kitDir, `dist/ui/${name}`);
  const files = readdirSync(dir).filter((f) => f.endsWith(".js") && !f.endsWith(".module.js"));
  mkdirSync(join(out, "ui"), { recursive: true });
  const target = join(out, "ui", `${name}.mjs`);
  writeFileSync(target, files.map((f) => `export * from "${pathToFileURL(join(dir, f)).href}";`).join("\n"));
  return pathToFileURL(target).href;
}

/** Transpiles one pattern file into out/<folder>/index.mjs, with ui imports pointing at dist. */
function transpile(folder, file, ext = "tsx") {
  const source = readFileSync(join(kitDir, `patterns/${folder}/${file}.${ext}`), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      verbatimModuleSyntax: false,
    },
  });
  const code = outputText
    .replace(/import\s+"\.\/\w+\.css";?/, "")
    .replace(/from "\.\.\/\.\.\/ui\/shared\/(\w+)"/g, (_, name) => `from "${dist(`shared/${name}`)}"`)
    .replace(/from "\.\.\/\.\.\/ui\/(\w+)"/g, (_, name) => `from "${shim(name)}"`)
    .replace(/from "\.\/([\w-]+)"/g, (_, name) => `from "./${name}.mjs"`);
  mkdirSync(join(out, folder), { recursive: true });
  const target = join(out, folder, ext === "ts" ? `${file}.mjs` : "index.mjs");
  writeFileSync(target, code);
  return target;
}

before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  if (!skip) {
    dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
    const { window } = dom;
    window.matchMedia = () => ({ matches: narrow, addEventListener() {}, removeEventListener() {} });
    window.HTMLElement.prototype.getBoundingClientRect = () => ({ width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0 });
    window.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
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
      getComputedStyle: window.getComputedStyle.bind(window),
    })) {
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    ({ createRoot } = await import("react-dom/client"));
  }
  data = await import(pathToFileURL(transpile("IntegrationsPattern", "integrations-data", "ts")).href);
  ({ IntegrationsPattern } = await import(pathToFileURL(transpile("IntegrationsPattern", "IntegrationsPattern")).href));
  logic = await import(dist("IntegrationPicker/integrationPicker.logic"));
});

after(async () => {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  dom?.window.close();
  rmSync(out, { recursive: true, force: true });
});

// One page at a time: an open Drawer left mounted would trap focus against the next test's Drawer.
afterEach(async () => {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  globalThis.document?.body.replaceChildren();
});

const ssr = (props = {}) => render(h(IntegrationsPattern, { viewport: false, ...props }));

async function mount(props = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(IntegrationsPattern, { viewport: false, ...props })));
  return container;
}

const solidPrimary = (html) => (html.match(/<button[^>]*class="[^"]*_solid_[^"]*_primary_[^"]*"/g) ?? []).length;
async function click(target) {
  await act(async () => target.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })));
}

async function key(target, name, init = {}) {
  await act(async () => target.dispatchEvent(new window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init })));
}

const dialog = () => document.querySelector('[role="dialog"]');
const buttonIn = (root, name) => [...root.querySelectorAll("button")].find((b) => b.textContent.trim() === name);

/** Types into a React-controlled input or textarea. */
async function type(field, value) {
  const proto = field.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, "value").set.call(field, value);
    field.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

describe("IntegrationPicker logic", () => {
  test("attention counts as connected and reads Needs attention; paused reads Paused", () => {
    const items = [
      { id: "a", name: "A", description: "", status: "connected" },
      { id: "b", name: "B", description: "", status: "attention" },
      { id: "c", name: "C", description: "", status: "available" },
      { id: "d", name: "D", description: "", status: "connected", paused: true },
    ];
    assert.equal(logic.connectedCount(items), 3);
    assert.deepEqual(logic.filterItems(items, "connected", "").map((i) => i.id), ["a", "b", "d"]);
    assert.equal(logic.tileState(items[1]), "attention");
    assert.equal(logic.tileState(items[3]), "paused");
    assert.equal(logic.tileState({ ...items[1], paused: true }), "attention", "attention outranks paused");
    assert.equal(logic.statusWord("attention"), "Needs attention");
    assert.equal(logic.statusWord("paused"), "Paused");
    assert.equal(logic.drawerState(items[1]).tone, "warning");
  });
});

describe("integrations data", () => {
  test("findExisting matches a typed name by name or id, ignoring case, spaces and punctuation", () => {
    assert.equal(data.findExisting(data.INTEGRATIONS, "stripe")?.id, "stripe");
    assert.equal(data.findExisting(data.INTEGRATIONS, "  Pay Pal ")?.id, "paypal");
    assert.equal(data.findExisting(data.INTEGRATIONS, "microsoft-teams")?.id, "teams");
    assert.equal(data.findExisting(data.INTEGRATIONS, "teams")?.id, "teams", "by id");
    assert.equal(data.findExisting(data.INTEGRATIONS, "Strip"), undefined, "no partial matches");
    assert.equal(data.findExisting(data.INTEGRATIONS, "   "), undefined);
    const kinds = ["stripe", "paypal", "discord"].map((id) => data.existingKind(data.INTEGRATIONS.find((i) => i.id === id)));
    assert.deepEqual(kinds, ["connected", "available", "comingSoon"]);
    assert.equal(data.existingKind({ ...data.INTEGRATIONS[0], status: "attention" }), "connected");
  });

  test("three connected apps, eight available and one coming soon; Slack needs you by default", () => {
    const items = data.withAttention(data.INTEGRATIONS);
    const connected = items.filter((i) => i.status === "connected" || i.status === "attention");
    assert.deepEqual(connected.map((i) => i.id), ["slack", "stripe", "shopify"]);
    assert.equal(items.find((i) => i.id === "slack").status, "attention");
    assert.equal(items.filter((i) => i.status === "available").length, 8);
    assert.deepEqual(items.filter((i) => i.status === "comingSoon").map((i) => i.id), ["discord"]);
    assert.equal(data.CONNECTED.summary(3, 1), "3 apps · 1 needs you");
    assert.equal(data.CONNECTED.summary(3, 0), "3 apps");
    assert.equal(data.CATALOGUE.note(8, 1), "8 available · 1 coming soon");
    const paypal = data.permissionsFor(items.find((i) => i.id === "paypal"));
    assert.deepEqual(paypal.map((p) => p.required), [true, true, false]);
  });
});

describe("integrations page", () => {
  test("header: title, subtitle with the example note, API keys and one solid primary", () => {
    const html = ssr();
    assert.match(html, /<main[^>]*class="layout-content"/);
    assert.match(html, /<h1[^>]*>Integrations<\/h1>/);
    assert.match(html, /The tools Northwind bills, collects and alerts through · example providers/);
    assert.match(html, />API keys</);
    assert.match(html, />Request integration</);
    assert.equal(solidPrimary(html), 1, "Reconnect is outline, Request integration stays the one primary");
  });

  test("Connected: count, hint, a row per connected app with its Badge, sync meta and Reconnect on Slack", () => {
    const html = ssr();
    assert.match(html, /<h2[^>]*>Connected<\/h2>/);
    assert.match(html, /3 apps · 1 needs you/);
    assert.match(html, /Open an app to change what it syncs, in Settings › Integrations/);
    assert.match(html, /aria-label="Connected apps"/);
    assert.match(html, />Reconnect needed</);
    assert.match(html, /access ran out 2 Dec/);
    assert.match(html, />Reconnect Slack</, "Reconnect is named for its app");
    assert.match(html, />synced 09:42 · next 09:57</);
    assert.equal((html.match(/>Connected<\/span>/g) ?? []).length >= 2, true, "Stripe and Shopify read Connected");
  });

  test("Add an app: only apps not yet connected, the note, Popular, Coming soon with no button, no Switch or menu", () => {
    const html = ssr();
    assert.match(html, /<h3[^>]*>Add an app<\/h3><span[^>]*>8 available · 1 coming soon</);
    assert.match(html, /placeholder="Search add an app"/);
    assert.match(html, />Used by 2\.1k teams</);
    assert.match(html, />Popular</);
    assert.match(html, />Coming soon</);
    assert.match(html, /aria-label="Add an app: 9 shown"/);
    assert.doesNotMatch(html, /role="switch"/, "pause lives in Settings, not on this page");
    assert.doesNotMatch(html, /actions"/, "no tile menu");
  });

  test("logos: a passed mark shows on its row and tile; others keep their icon", () => {
    const html = ssr({ logos: { stripe: h("svg", { "data-mark": "stripe" }), paypal: h("svg", { "data-mark": "paypal" }) } });
    assert.match(html, /data-mark="stripe"/);
    assert.match(html, /data-mark="paypal"/);
  });

  test("All connected: attention off, every row Connected and no Reconnect", () => {
    const html = ssr({ attention: false });
    assert.match(html, />3 apps</);
    assert.doesNotMatch(html, /Reconnect needed/);
    assert.doesNotMatch(html, />Reconnect Slack</);
  });

  test("empty search and loading", () => {
    assert.match(ssr({ defaultQuery: "quickbok invoices" }), /No integrations match “quickbok invoices”/);
    const loading = ssr({ loading: true });
    assert.match(loading, /aria-busy="true"/);
    assert.match(loading, />Integrations<\/h1>/, "the header stays while rows and tiles load");
    assert.match(loading, /Loading connected apps/);
  });
});

describe("integrations interactions", { skip }, () => {
  test("Connect opens the PayPal dialog: about, Bill payments to, locked required permissions; Escape returns focus", async () => {
    const root = await mount();
    const connect = [...root.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === "Connect" && document.getElementById(b.getAttribute("aria-describedby") ?? "")?.textContent === "PayPal",
    );
    connect.focus();
    await click(connect);
    const box = dialog();
    assert.ok(box, "dialog open");
    assert.match(box.textContent, /Connect PayPal/);
    assert.match(box.textContent, /Payments · by PayPal · used by 2\.1k teams/);
    assert.match(box.textContent, /Paid invoices are marked paid in Northwind/);
    assert.match(box.textContent, /Bill payments to/);
    assert.match(box.textContent, /What PayPal can do/);
    assert.match(box.textContent, /You’ll sign in on PayPal next/);
    assert.match(box.textContent, /Continue to PayPal/);
    const boxes = [...box.querySelectorAll('input[type="checkbox"]')];
    assert.deepEqual(boxes.map((i) => [i.checked, i.disabled]), [[true, true], [true, true], [false, false]]);
    assert.equal((box.textContent.match(/Required/g) ?? []).length, 2);
    assert.ok(box.querySelector('[role="radiogroup"]') === null, "no entity RadioGroup");
    await key(document, "Escape");
    assert.equal(dialog(), null);
    assert.ok(document.activeElement === connect, "focus back on Connect");
  });

  test("Continue hands off: onConnect gets the account and permissions", async () => {
    const calls = [];
    await mount({ defaultConnectId: "paypal", onConnect: (id, settings) => calls.push([id, settings]) });
    await click(buttonIn(dialog(), "Continue to PayPal"));
    assert.deepEqual(calls, [["paypal", { account: "us", permissions: ["button", "status"] }]]);
  });

  test("Reconnect on Slack runs the Connect dialog; the demo hand-off turns the row Connected", async () => {
    const root = await mount();
    await click(buttonIn(root, "Reconnect"));
    assert.match(dialog().textContent, /Connect Slack/);
    await click(buttonIn(dialog(), "Continue to Slack"));
    assert.equal(dialog(), null);
    // The Badge crossfades its old word out (kit BlurCrossfade); wait for it to settle.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 600)));
    assert.equal(buttonIn(root, "Reconnect"), undefined, "no Reconnect once it is back");
    assert.match(root.querySelector('[aria-label="Connected apps"]').textContent, /Slack.*synced just now/);
    assert.doesNotMatch(root.querySelector('[aria-label="Connected apps"] [role="listitem"]').getAttribute("aria-label"), /Reconnect needed/);
    assert.match(root.textContent, /3 apps(?! ·)/);
  });

  test("a connected row opens Configure: tabs with the Activity count, Save mapping, Disconnect behind an AlertDialog", async () => {
    const disconnected = [];
    const root = await mount({ onDisconnect: (id) => disconnected.push(id) });
    const row = [...root.querySelectorAll('[aria-label="Connected apps"] button')].find((b) => b.textContent.includes("Stripe"));
    await click(row);
    const panel = dialog();
    assert.ok(panel, "Configure panel open");
    assert.match(panel.textContent, /Stripe/);
    const tabs = [...panel.querySelectorAll('[role="tab"]')].map((t) => t.textContent);
    assert.deepEqual(tabs.map((t) => t.replace(/[+\d]+/g, "").trim()), ["Mapping", "Sync rules", "Activity"]);
    assert.match(tabs[2], /48/);
    assert.match(panel.textContent, /Save mapping/);
    await click([...panel.querySelectorAll("button")].find((b) => b.textContent.trim() === "Disconnect"));
    const confirm = document.querySelector('[role="alertdialog"]');
    assert.ok(confirm, "AlertDialog open");
    assert.match(confirm.textContent, /Disconnect Stripe\?/);
    await click([...confirm.querySelectorAll("button")].find((b) => b.textContent.trim() === "Disconnect"));
    assert.deepEqual(disconnected, ["stripe"]);
    assert.match(root.textContent, /2 apps · 1 needs you/, "Stripe leaves Connected");
    assert.match(root.textContent, /9 available · 1 coming soon/, "and joins Add an app");
  });

  test("narrow picker: a category Select, three rows and Show 6 more", async () => {
    width = 390;
    const root = await mount();
    assert.ok(root.querySelector('button[aria-label="Category"]'));
    assert.equal(root.querySelectorAll('[aria-label="Add an app: 9 shown"] > li').length, 3);
    assert.ok(buttonIn(root, "Show 6 more"));
    width = 1200;
  });

  test("Request integration: name is required, Send calls onRequest, then the sent state with the reply email", async () => {
    const sent = [];
    const root = await mount({ onRequest: (request) => sent.push(request) });
    await click(buttonIn(root, "Request integration"));
    const box = dialog();
    assert.match(box.textContent, /Request an integration/);
    await click(buttonIn(box, "Send request"));
    assert.equal(sent.length, 0, "nothing sent without a name");
    assert.match(box.textContent, /Enter the provider’s name\./);
    await type(box.querySelector("input"), "Chargebee");
    await type(box.querySelector("textarea"), "Subscriptions for the EU entity");
    await click(buttonIn(box, "Send request"));
    assert.deepEqual(sent, [{ name: "Chargebee", reason: "Subscriptions for the EU entity" }]);
    // The dialog turns into its sent state: where the reply goes, and Done in place of Send.
    const done = dialog();
    assert.match(done.textContent, /Request sent/);
    assert.match(done.textContent, /We’ll email you at alex@northwind\.example\./);
    assert.match(done.textContent, /when Chargebee is ready/);
    assert.equal(buttonIn(done, "Send request"), undefined);
    assert.ok(document.activeElement === buttonIn(done, "Done"), "focus on Done");
    assert.match(
      root.querySelector('[role="status"].integrations-pattern__sr-only').textContent,
      /Request sent for Chargebee\. We’ll email you at alex@northwind\.example\./,
    );
    await click(buttonIn(done, "Done"));
    assert.equal(dialog(), null, "Done closes it");
  });

  test("the empty search's Request an integration fills the name with the search text", async () => {
    const root = await mount({ defaultQuery: "chargebee" });
    await click(buttonIn(root, "Request an integration"));
    assert.equal(dialog().querySelector("input").value, "chargebee");
  });

  test("a typed name already in the catalogue shows a notice with its action instead of Send", async () => {
    const root = await mount();
    const trigger = buttonIn(root, "Request integration");
    trigger.focus(); // a real click focuses the button; the dialogs hand focus back to it
    await click(trigger);
    let box = dialog();
    await type(box.querySelector("input"), "stripe");
    assert.match(box.textContent, /Stripe is already connected/);
    assert.equal(buttonIn(box, "Send request"), undefined, "nothing to send");
    assert.equal(box.querySelector("textarea")?.outerHTML ?? null, null, "the reason is left out");
    await type(box.querySelector("input"), "PayPal");
    assert.match(box.textContent, /PayPal is already available/);
    await type(box.querySelector("input"), "Discord");
    assert.match(box.textContent, /Discord is coming soon/);
    assert.ok(buttonIn(box, "Send request"), "coming soon can still be requested");
    await type(box.querySelector("input"), "PayPal");
    await click(buttonIn(box, "Connect"));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
    box = dialog();
    assert.match(box.textContent, /Connect PayPal/, "Connect opens the Connect dialog");
    await key(document, "Escape");
    assert.equal(dialog(), null);
    assert.ok(document.activeElement === trigger, "focus back on Request integration");
  });

  test("Configure on an already connected match opens its panel", async () => {
    const root = await mount();
    await click(buttonIn(root, "Request integration"));
    await type(dialog().querySelector("input"), "Stripe");
    await click(buttonIn(dialog(), "Configure"));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
    assert.ok(document.querySelector('[role="tab"]'), "the Configure panel with its tabs");
    assert.match(dialog().textContent, /Stripe/);
  });
});
