/**
 * AccountSecurityPattern: the Account and Security pages inside the settings pattern's shell. Copy-in source (not in dist), so this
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
const out = mkdtempSync(join(kitDir, ".account-security-test-"));
const FOLDERS = ["SettingsPattern", "AccountSecurityPattern"];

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
  ({ AccountSecurityPattern: Pattern } = await import(pathToFileURL(join(out, "AccountSecurityPattern/index.mjs")).href));
  data = await import(pathToFileURL(join(out, "AccountSecurityPattern/account-security-data.mjs")).href);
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
const dialog = () => document.querySelector('[role="alertdialog"], [role="dialog"]');

const source = readFileSync(join(kitDir, "patterns/AccountSecurityPattern/AccountSecurityPattern.tsx"), "utf8");
const css = readFileSync(join(kitDir, "patterns/AccountSecurityPattern/AccountSecurityPattern.css"), "utf8");
const contract = JSON.parse(readFileSync(join(kitDir, "contracts/patterns/account-security.json"), "utf8"));
const index = JSON.parse(readFileSync(join(kitDir, "contracts/index.json"), "utf8"));

describe("account-security contract", () => {
  test("is a copy-in template that requires settings, listed in the index", () => {
    assert.equal(contract.id, "account-security");
    assert.equal(contract.level, "template");
    assert.equal(contract.delivery, "copy-in");
    assert.deepEqual(contract.requires, ["settings"]);
    const entry = index.find((item) => item.id === "account-security");
    assert.ok(entry, "index entry");
    assert.equal(entry.path, "contracts/patterns/account-security.json");
    assert.equal(entry.add, "npx agentic-ds-kit add account-security");
    assert.equal(entry.intent, contract.intent);
  });

  test("source composes kit pieces only: no raw colour, no local rows, switches or dialogs", () => {
    assert.doesNotMatch(source + css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|--color-/);
    assert.doesNotMatch(source, /<table|<dialog|role="dialog"|role="listbox"|role="switch"|type="radio"/);
    assert.match(source, /from "\.\.\/SettingsPattern"/);
    assert.doesNotMatch(source, /from "\.\.\/SettingsPattern\//, "only the settings pattern's public index");
    for (const kit of ["ListView", "Meter", "PageHeader", "FieldSet", "Field", "RadioGroup", "SaveBar", "Switch", "AlertDialog", "Section", "Skeleton"]) {
      assert.match(source, new RegExp(`from "\\.\\./\\.\\./ui/${kit}"`), kit);
    }
  });
});

describe("account-security data", { skip }, () => {
  test("3 of 4 protections, 2 recovery codes, 3 sessions with one this device, 10 of 12 with two-step", () => {
    assert.equal(data.PROTECTIONS.on, 3);
    assert.equal(data.PROTECTIONS.total, 4);
    assert.equal(data.TWO_FACTOR.codes.length, 2);
    assert.equal(data.SESSIONS.length, 3);
    assert.equal(data.SESSIONS.filter((s) => s.current).length, 1);
    assert.equal(data.TWO_STEP.total - data.TWO_STEP.on, data.NOT_SET_UP.length);
  });
});

describe("AccountSecurityPattern Account (wide)", { skip }, () => {
  test("Profile is current in the settings nav; personal scope; one solid primary, Save changes", async () => {
    await mount();
    const nav = document.querySelector('nav[aria-label="Settings"]');
    assert.ok(nav, "settings nav");
    assert.equal(nav.querySelector('[aria-current="page"]')?.textContent.trim(), "Profile");
    const main = document.querySelector('main[aria-label="Settings: Account"]');
    assert.ok(main);
    assert.match(main.querySelector(".layout-header").textContent, /Personal setting · only changes it for you/);
    assert.equal(solidPrimary(), 1);
    assert.ok(buttonNamed("Save changes"));
  });

  test("profile: Change photo, Name edited, Email hint; the SaveBar says it saves the profile only", async () => {
    const root = await mount();
    assert.ok(buttonNamed("Change photo"));
    const name = root.querySelector('input[name="name"]');
    assert.equal(name.value, "Priya Shah-Okafor");
    assert.match(name.getAttribute("aria-describedby") ?? "", /-changed/);
    assert.match(root.textContent, /A new address works once you open the link we send to it\./);
    const bar = root.querySelector('[role="region"][aria-label="Save changes"]');
    assert.match(bar.textContent, /1 unsaved change/);
    assert.match(bar.textContent, /Name · Profile only; security actions save on their own/);
    await click(buttonNamed("Discard"));
    assert.equal(root.querySelector('input[name="name"]').value, "Priya Shah");
  });

  test("checkup: 3 of 4 protections on, the next step, 3 / 4 and a Meter at 75%", async () => {
    const root = await mount();
    assert.match(root.textContent, /3 of 4 protections on/);
    assert.match(root.textContent, /Make new recovery codes to finish\. One device worth a look below\./);
    assert.match(root.textContent, /3 \/ 4/);
    const meter = root.querySelector('[role="progressbar"][aria-label="3 of 4 protections on"]');
    assert.ok(meter, "kit Meter");
    assert.equal(meter.getAttribute("aria-valuenow"), "75");
  });

  test("protections: Password (Set, Change) and Two-factor (On, open) with method, codes and Turn off", async () => {
    const root = await mount();
    const list = root.querySelector('[aria-label="Protections"]');
    assert.match(list.textContent, /Password/);
    assert.match(list.textContent, /Set/);
    assert.ok([...list.querySelectorAll("button")].some((b) => b.textContent.trim() === "Change"));
    assert.match(list.textContent, /Authenticator app · added 12 Mar/);
    const radios = [...root.querySelectorAll('input[type="radio"]')];
    assert.deepEqual(radios.map((r) => r.closest("label")?.textContent.trim()), ["Authenticator app", "Security key", "Text message"]);
    assert.ok(radios[0].checked);
    assert.match(root.textContent, /2 of 10 left/);
    const codes = root.querySelector(".account-security-pattern__code-list");
    assert.deepEqual([...codes.querySelectorAll("li")].map((li) => li.textContent), ["H8RT-5LCA", "ZQ1M-7YBK"]);
    assert.ok(buttonNamed("Download"));
    assert.ok(buttonNamed("Make new codes"));
    assert.ok(buttonNamed("Turn off two-factor"));
  });

  test("Change opens the Password row: current and new password Fields", async () => {
    const root = await mount();
    const change = [...root.querySelector('[aria-label="Protections"]').querySelectorAll("button")].find((b) => b.textContent.trim() === "Change");
    await click(change);
    assert.ok(root.querySelector('input[name="current-password"]'));
    assert.ok(root.querySelector('input[name="new-password"]'));
  });

  test("sessions: This device has no Sign out; the others do; Unused 6 days is a Badge word", async () => {
    const root = await mount();
    const list = root.querySelector('[aria-label="Your sessions"]');
    assert.match(root.textContent, /Signed in on 3 devices/);
    assert.match(list.textContent, /This device/);
    assert.match(list.textContent, /Unused 6 days/);
    assert.equal([...list.querySelectorAll("button")].filter((b) => b.textContent.trim() === "Sign out").length, 2);
    await click(buttonNamed("Sign out other sessions"));
    assert.doesNotMatch(root.querySelector('[aria-label="Your sessions"]').textContent, /Safari on iPhone/);
  });

  test("Turn off confirm: danger AlertDialog with what stops working; Keep it on keeps it", async () => {
    const root = await mount();
    await click(buttonNamed("Turn off two-factor"));
    const box = dialog();
    assert.match(box.textContent, /Turn off two-factor sign-in\?/);
    assert.match(box.textContent, /Your 2 recovery codes stop working/);
    assert.match(box.textContent, /Owners get an email that you turned it off/);
    await click([...box.querySelectorAll("button")].find((b) => b.textContent.trim() === "Keep it on"));
    assert.ok(dialog() === null);
    assert.match(root.textContent, /3 of 4 protections on/);
  });

  test("Turn off turns it off: Off Badge, 2 of 4 protections", async () => {
    const root = await mount({ defaultTurnOffOpen: true });
    await click([...dialog().querySelectorAll("button")].find((b) => b.textContent.trim() === "Turn off"));
    assert.match(root.textContent, /2 of 4 protections on/);
    assert.equal(buttonNamed("Turn off two-factor"), undefined);
  });

  test("loading: skeletons, no rows", async () => {
    const root = await mount({ state: "loading" });
    assert.match(root.textContent, /Loading protections/);
    assert.match(root.textContent, /Loading sessions/);
    assert.ok(root.querySelector('[aria-label="Protections"]') === null);
  });
});

describe("AccountSecurityPattern Security (wide)", { skip }, () => {
  test("Security is current; workspace scope; members without two-step with Remind; one solid primary", async () => {
    const root = await mount({ section: "security" });
    assert.equal(document.querySelector('nav[aria-label="Settings"] [aria-current="page"]')?.textContent.trim(), "Security");
    assert.match(root.querySelector(".layout-header").textContent, /Workspace setting · applies to all 12 members · owners can change it/);
    assert.match(root.textContent, /10 of 12 members have two-step/);
    const members = root.querySelector('[aria-label="Members without two-step"]');
    assert.match(members.textContent, /Maya Chen/);
    assert.match(members.textContent, /Reminded today/);
    await click([...members.querySelectorAll("button")].find((b) => b.textContent.trim() === "Remind"));
    assert.equal([...members.querySelectorAll("button")].filter((b) => b.textContent.trim() === "Remind").length, 0);
    assert.equal(solidPrimary(), 1);
    assert.ok(buttonNamed("Save sign-in rules"));
  });

  test("sign-in rules: SSO Connected, Require SSO edited, the save row says what saving does; Cancel resets", async () => {
    const root = await mount({ section: "security" });
    assert.match(root.querySelector('[aria-label="Single sign-on"]').textContent, /Connected/);
    const switches = [...root.querySelectorAll('[role="switch"]')];
    assert.equal(switches.length, 2);
    assert.match(root.textContent, /1 unsaved change/);
    assert.match(root.textContent, /Require SSO · members sign out at their next visit/);
    assert.match(root.textContent, /Edited/);
    await click(buttonNamed("Cancel"));
    assert.match(root.textContent, /All changes saved/);
  });

  test("Danger zone: Delete workspace asks you to type the name", async () => {
    await mount({ section: "security" });
    await click(buttonNamed("Delete workspace"));
    assert.match(dialog().textContent, /Delete Northwind Studio\?/);
    assert.ok(dialog().querySelector("input"), "type-to-confirm");
  });

  test("other sections fall through to the settings pattern's own page", async () => {
    await mount({ section: "notifications" });
    assert.ok(document.querySelector('main[aria-label="Settings: Notifications"]'));
  });
});

describe("AccountSecurityPattern narrow", { skip }, () => {
  test("Account: Back to Settings, no Change, vertical Method, Sign out other sessions full width", async () => {
    const root = await mount({}, { wide: false });
    assert.ok(buttonNamed("Settings"), "Back to Settings step");
    assert.ok(document.querySelector('nav[aria-label="Settings"]') === null);
    assert.equal([...root.querySelector('[aria-label="Protections"]').querySelectorAll("button")].some((b) => b.textContent.trim() === "Change"), false);
    assert.ok(buttonNamed("Sign out other sessions"));
    assert.equal(solidPrimary(), 1);
  });

  test("Security: Back to Settings, short SSO row, Save sign-in rules", async () => {
    const root = await mount({ section: "security" }, { wide: false });
    assert.ok(buttonNamed("Settings"));
    assert.match(root.querySelector('[aria-label="Single sign-on"]').textContent, /Okta SSO/);
    assert.ok(buttonNamed("Save sign-in rules"));
  });

  test("Settings goes to the index page", async () => {
    await mount({}, { wide: false });
    await click(buttonNamed("Settings"));
    assert.ok(document.querySelector('main[aria-label="Settings"]'));
  });
});
