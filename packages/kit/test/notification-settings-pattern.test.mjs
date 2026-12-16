/**
 * NotificationSettingsPattern: the Notifications page inside the settings pattern's shell. Copy-in source (not in dist), so this
 * transpiles it and the settings pattern it renders into a temp folder inside the kit, with ../../ui imports
 * pointing at the built kit (dist). `npm test` builds first.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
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
const out = mkdtempSync(join(kitDir, ".notification-settings-test-"));
const FOLDERS = ["SettingsPattern", "NotificationSettingsPattern"];

let h;
let act;
let createRoot;
let dom;
let Pattern;
let narrow = false;
const mounted = [];

/** A ui folder's public names: every built file in dist/ui/<name> but the CSS module maps. */
function shim(name) {
  const target = join(out, "ui", `${name}.mjs`);
  const dir = join(kitDir, `dist/ui/${name}`);
  const files = readdirSync(dir).filter((f) => f.endsWith(".js") && !f.endsWith(".module.js"));
  mkdirSync(join(out, "ui"), { recursive: true });
  writeFileSync(target, files.map((f) => `export * from "${pathToFileURL(join(dir, f)).href}";`).join("\n"));
  return pathToFileURL(target).href;
}

/** Transpiles every source file of a pattern folder into out/<folder>/<file>.mjs. */
function transpileFolder(folder) {
  mkdirSync(join(out, folder), { recursive: true });
  for (const file of readdirSync(join(kitDir, "patterns", folder))) {
    const match = /^(.+)\.(tsx?)$/.exec(file);
    if (!match) continue;
    const source = readFileSync(join(kitDir, "patterns", folder, file), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, verbatimModuleSyntax: false },
    });
    const code = outputText
      .replace(/^import "\.\/[\w-]+\.css";$/gm, "")
      .replace(/from "\.\.\/\.\.\/ui\/(\w+)"/g, (_, name) => `from "${shim(name)}"`)
      .replace(/from "\.\.\/\.\.\/ui\/shared\/(\w+)"/g, (_, name) => `from "${pathToFileURL(join(kitDir, `dist/ui/shared/${name}.js`)).href}"`)
      .replace(/from "\.\.\/(\w+Pattern)"/g, 'from "../$1/index.mjs"')
      .replace(/from "\.\/([\w-]+)"/g, 'from "./$1.mjs"')
      .replace(/from "((?:react|react-dom|lucide-react)(?:\/[\w-]+)?)"/g, (_, name) => `from "${import.meta.resolve(name)}"`);
    writeFileSync(join(out, folder, `${match[1]}.mjs`), code);
  }
}

function installDom() {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    HTMLButtonElement: window.HTMLButtonElement,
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
  // Narrow is the viewport below --grid-breakpoint-md (64rem); the test flips it per case.
  window.matchMedia = (query) => ({
    matches: narrow && query.includes("64rem"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  globalThis.matchMedia = window.matchMedia;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}


let data;

before(async () => {
  if (skip) return;
  installDom();
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  for (const folder of FOLDERS) transpileFolder(folder);
  ({ NotificationSettingsPattern: Pattern } = await import(pathToFileURL(join(out, "NotificationSettingsPattern/index.mjs")).href));
  data = await import(pathToFileURL(join(out, "NotificationSettingsPattern/notification-settings-data.mjs")).href);
});

after(async () => {
  if (!skip) {
    while (mounted.length) {
      const root = mounted.pop();
      await act(async () => root.unmount());
    }
    document.body.innerHTML = "";
    dom.window.close();
  }
  rmSync(out, { recursive: true, force: true });
});

async function mount(props = {}, { wide = true } = {}) {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
  narrow = !wide;
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(Pattern, { appHref: "#", ...props })));
  return container;
}

async function click(target) {
  await act(async () => target.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })));
}

const buttonNamed = (name) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === name);
const solidPrimary = () => document.querySelectorAll('button[class*="_solid_"][class*="_primary_"]').length;
const switchNamed = (name) => document.querySelector(`[role="switch"][aria-label="${name}"]`);
const saveBar = () => document.querySelector('[role="region"][aria-label="Save changes"]');

const source = readFileSync(join(kitDir, "patterns/NotificationSettingsPattern/NotificationSettingsPattern.tsx"), "utf8");
const css = readFileSync(join(kitDir, "patterns/NotificationSettingsPattern/NotificationSettingsPattern.css"), "utf8");
const contract = JSON.parse(readFileSync(join(kitDir, "contracts/patterns/notification-settings.json"), "utf8"));
const index = JSON.parse(readFileSync(join(kitDir, "contracts/index.json"), "utf8"));

describe("notification-settings contract", () => {
  test("is a copy-in template that requires settings, listed in the index", () => {
    assert.equal(contract.id, "notification-settings");
    assert.equal(contract.level, "template");
    assert.equal(contract.delivery, "copy-in");
    assert.deepEqual(contract.requires, ["settings"]);
    const entry = index.find((item) => item.id === "notification-settings");
    assert.ok(entry, "index entry");
    assert.equal(entry.path, "contracts/patterns/notification-settings.json");
    assert.equal(entry.add, "npx agentic-ds-kit add notification-settings");
    assert.equal(entry.intent, contract.intent);
  });

  test("source composes kit pieces only: no raw colour, no local tables, switches or time inputs", () => {
    assert.doesNotMatch(source + css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|--color-/);
    assert.doesNotMatch(source, /<table|<input|role="switch"|type="time"|type="checkbox"/);
    assert.match(source, /from "\.\.\/SettingsPattern"/);
    assert.doesNotMatch(source, /from "\.\.\/SettingsPattern\//, "only the settings pattern's public index");
    for (const kit of ["Alert", "Checkbox", "PageHeader", "Field", "SaveBar", "Section", "Select", "Skeleton", "Switch", "Table", "TimePicker"]) {
      assert.match(source, new RegExp(`from "\\.\\./\\.\\./ui/${kit}"`), kit);
    }
    assert.match(source, /compact: true/, "channel lanes are compact");
    assert.doesNotMatch(source, /\bstack\b=|stack:/, "the Table never stacks");
  });
});

describe("notification-settings data", { skip }, () => {
  test("5 Needs you and 5 Updates kinds; the draft differs from saved in one channel and quiet hours", () => {
    assert.equal(data.KINDS.filter((k) => k.group === "needs-you").length, 5);
    assert.equal(data.KINDS.filter((k) => k.group === "updates").length, 5);
    const diffs = data.KINDS.flatMap((k) =>
      ["inApp", "email", "slack"].filter((c) => data.PREFS_DRAFT[k.id][c] !== data.PREFS_SAVED[k.id][c]).map((c) => `${k.id}:${c}`),
    );
    assert.deepEqual(diffs, ["plan:email"]);
    assert.equal(data.QUIET_SAVED.on, false);
    assert.equal(data.QUIET_DRAFT.on, true);
  });
});

describe("NotificationSettingsPattern (wide)", { skip }, () => {
  test("Notifications is current in the settings nav; personal scope; one solid primary, Save changes", async () => {
    const root = await mount();
    const nav = document.querySelector('nav[aria-label="Settings"]');
    assert.ok(nav, "settings nav");
    assert.equal(nav.querySelector('[aria-current="page"]')?.textContent.trim(), "Notifications");
    const main = document.querySelector('main[aria-label="Settings: Notifications"]');
    assert.ok(main);
    assert.equal(document.querySelectorAll("main").length, 1, "no nested main");
    assert.match(main.querySelector(".layout-header").textContent, /Personal setting · only changes it for you/);
    assert.equal(solidPrimary(), 1);
    assert.ok(buttonNamed("Save changes"));
    assert.match(root.textContent, /Needs you/);
    assert.match(root.textContent, /These are sent right away, never bundled\./);
  });

  test("Slack paused: warning Alert with Reconnect; every Slack Switch disabled, values kept", async () => {
    let reconnected = 0;
    const root = await mount({ onReconnect: () => reconnected++ });
    assert.match(root.textContent, /Slack is paused/);
    assert.match(root.textContent, /Access ran out on 2 Dec\. Your Slack choices are kept for when it's back\./);
    await click(buttonNamed("Reconnect"));
    assert.equal(reconnected, 1);
    const slack = [...document.querySelectorAll('[role="switch"][aria-label$=" in Slack"]')];
    assert.equal(slack.length, 10);
    assert.ok(slack.every((s) => s.disabled || s.getAttribute("aria-disabled") === "true"));
    assert.equal(switchNamed("Agent needs approval in Slack").getAttribute("aria-checked"), "true");
    assert.equal(switchNamed("Payment failed in Slack").getAttribute("aria-checked"), "false");
  });

  test("two Tables with Kind, In app, Email, Slack; values as drawn", async () => {
    await mount();
    for (const name of ["Needs you", "Updates"]) {
      const table = document.querySelector(`[aria-label="${name}"]`);
      assert.ok(table, name);
      assert.deepEqual([...table.querySelectorAll("th")].map((th) => th.textContent.trim()), ["Kind", "In app", "Email", "Slack"]);
      assert.equal(table.querySelectorAll("tbody tr").length, 5);
    }
    const on = (name) => switchNamed(name).getAttribute("aria-checked") === "true";
    assert.equal(on("Plan ready for review by email"), false);
    assert.equal(on("Run failed by email"), true);
    assert.equal(on("Product news in app"), false);
    assert.equal(on("Product news by email"), true);
    assert.equal(on("Invoice viewed by email"), false);
    assert.match(document.body.textContent, /Collections wants to send a final notice/);
    assert.match(document.body.textContent, /Acme Ltd opened INV-2026-0118/);
  });

  test("dirty: the SaveBar names Plan ready for review by email and Quiet hours; Cancel puts them back", async () => {
    await mount();
    assert.match(saveBar().textContent, /2 unsaved changes/);
    assert.match(saveBar().textContent, /Plan ready for review by email, Quiet hours/);
    assert.match(document.body.textContent, /Was off/);
    await click(buttonNamed("Cancel"));
    assert.equal(switchNamed("Plan ready for review by email").getAttribute("aria-checked"), "true");
    assert.doesNotMatch(document.body.textContent, /Was off/);
    assert.doesNotMatch(saveBar()?.textContent ?? "", /unsaved/);
  });

  test("toggling a channel adds it to the SaveBar; Save keeps it", async () => {
    let savedWith = null;
    await mount({ onSave: (value) => (savedWith = value) });
    await click(switchNamed("Mentions in app"));
    assert.match(saveBar().textContent, /3 unsaved changes/);
    assert.match(saveBar().textContent, /Mentions in app/);
    await click(buttonNamed("Save changes"));
    assert.equal(savedWith.prefs.mentions.inApp, false);
    assert.equal(savedWith.quiet.on, true);
    assert.doesNotMatch(saveBar()?.textContent ?? "", /unsaved/);
  });

  test("digest and quiet hours: Daily at 08:00 with the hint; From, To, Days, Let Needs you through", async () => {
    const root = await mount();
    assert.match(root.textContent, /Send it/);
    assert.match(root.textContent, /Daily at 08:00/);
    assert.match(root.textContent, /Tomorrow: about 14 updates in one email/);
    const quiet = [...root.querySelectorAll('[role="switch"]')].filter((s) => !s.getAttribute("aria-label"));
    assert.equal(quiet.length, 1, "the quiet hours Switch is named by its visible label");
    assert.equal(quiet[0].getAttribute("aria-checked"), "true");
    assert.match(root.textContent, /From/);
    assert.match(root.textContent, /Every day/);
    assert.match(root.textContent, /Europe\/London/);
    const box = root.querySelector('input[type="checkbox"]');
    assert.ok(box.checked);
    assert.match(root.textContent, /Email waits until 08:00\./);
  });

  test("slack connected: no Alert, Slack Switches enabled", async () => {
    const root = await mount({ slack: "connected" });
    assert.doesNotMatch(root.textContent, /Slack is paused/);
    assert.equal(buttonNamed("Reconnect"), undefined);
    const slack = switchNamed("Mentions in Slack");
    assert.ok(!slack.disabled && slack.getAttribute("aria-disabled") !== "true");
  });

  test("loading: skeletons, no Tables", async () => {
    const root = await mount({ state: "loading" });
    assert.match(root.textContent, /Loading Needs you/);
    assert.match(root.textContent, /Loading quiet hours/);
    assert.equal(saveBar(), null, "no SaveBar while loading");
    assert.ok(root.querySelector('[aria-label="Needs you"][role="region"], table') === null);
  });

  test("other sections fall through to the settings pattern's own page", async () => {
    await mount({ section: "general" });
    assert.ok(document.querySelector('main[aria-label="Settings: General"]'));
  });
});

describe("NotificationSettingsPattern narrow", { skip }, () => {
  test("Back to Settings, no settings nav, the Tables keep four columns, one solid primary", async () => {
    await mount({}, { wide: false });
    assert.ok(buttonNamed("Settings"), "Back to Settings step");
    assert.ok(document.querySelector('nav[aria-label="Settings"]') === null);
    const table = document.querySelector('[aria-label="Needs you"]');
    assert.equal(table.querySelectorAll("thead th").length, 4);
    assert.equal(solidPrimary(), 1);
  });

  test("Settings goes to the index page", async () => {
    await mount({}, { wide: false });
    await click(buttonNamed("Settings"));
    assert.ok(document.querySelector('main[aria-label="Settings"]'));
  });
});
