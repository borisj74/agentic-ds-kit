/**
 * TeamMembersPattern: the Team page inside the settings pattern's shell. Copy-in source (not in dist), so this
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
const out = mkdtempSync(join(kitDir, ".team-members-test-"));
const FOLDERS = ["SettingsPattern", "TeamMembersPattern"];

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
  ({ TeamMembersPattern: Pattern } = await import(pathToFileURL(join(out, "TeamMembersPattern/index.mjs")).href));
  data = await import(pathToFileURL(join(out, "TeamMembersPattern/team-members-data.mjs")).href);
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
const groupLabels = (root) =>
  [...root.querySelectorAll('[role="group"]')].map((group) => document.getElementById(group.getAttribute("aria-labelledby"))?.textContent);

const source = readFileSync(join(kitDir, "patterns/TeamMembersPattern/TeamMembersPattern.tsx"), "utf8");
const css = readFileSync(join(kitDir, "patterns/TeamMembersPattern/TeamMembersPattern.css"), "utf8");
const contract = JSON.parse(readFileSync(join(kitDir, "contracts/patterns/team-members.json"), "utf8"));
const index = JSON.parse(readFileSync(join(kitDir, "contracts/index.json"), "utf8"));

describe("team-members contract", () => {
  test("is a copy-in template that requires settings, listed in the index", () => {
    assert.equal(contract.id, "team-members");
    assert.equal(contract.level, "template");
    assert.equal(contract.delivery, "copy-in");
    assert.deepEqual(contract.requires, ["settings"]);
    const entry = index.find((item) => item.id === "team-members");
    assert.ok(entry, "index entry");
    assert.equal(entry.path, "contracts/patterns/team-members.json");
    assert.equal(entry.add, "npx agentic-ds-kit add team-members");
  });

  test("source composes kit pieces only: no raw colour, no local rows, tables or dialogs", () => {
    assert.doesNotMatch(source + css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|--color-/);
    assert.doesNotMatch(source, /<table|<dialog|role="dialog"|role="listbox"/);
    assert.match(source, /from "\.\.\/SettingsPattern"/);
    for (const kit of ["ListView", "Meter", "PageHeader", "SegmentedControl", "DropdownMenu", "AlertDialog", "Drawer", "Empty"]) {
      assert.match(source, new RegExp(`from "\\.\\./\\.\\./ui/${kit}"`), kit);
    }
  });
});

describe("team-members data", { skip }, () => {
  test("12 of 15 seats: 10 members and 2 invites; 4 roles with a plain line each", () => {
    assert.equal(data.PEOPLE.length, 12);
    assert.equal(data.PEOPLE.filter((p) => p.status === "invited" || p.status === "expired").length, 2);
    assert.deepEqual(data.ROLES.map((r) => r.group), ["Owner", "Admins", "Billing", "Members"]);
    for (const role of data.ROLES) assert.ok(role.can.length > 10, role.id);
  });
});

describe("TeamMembersPattern wide", { skip }, () => {
  test("Team is current in the settings nav; one solid primary, Invite people, in the header", async () => {
    await mount();
    const nav = document.querySelector('nav[aria-label="Settings"]');
    assert.ok(nav, "settings nav");
    assert.equal(nav.querySelector('[aria-current="page"]')?.textContent.trim(), "Team");
    const main = document.querySelector('main[aria-label="Settings: Team"]');
    assert.ok(main);
    assert.match(main.querySelector("header, .layout-header").textContent, /applies to all 12 members · owners and admins can invite and change roles/);
    assert.equal(solidPrimary(), 1);
    assert.ok(buttonNamed("Invite people"));
  });

  test("seats: 3 seats left, the price, a Meter of seats used and the legend", async () => {
    const root = await mount();
    assert.match(root.textContent, /3 seats left/);
    assert.match(root.textContent, /12 of 15 on Pro · extra seats \$29 \/ month/);
    assert.match(root.textContent, /10 members · 2 pending invites · 3 free/);
    assert.ok(root.querySelector('[aria-label="12 of 15 seats used"], [aria-label^="12 of 15 seats used"]'));
  });

  test("groups by role with counts and what each role can do; the owner has no checkbox", async () => {
    const root = await mount();
    const labels = groupLabels(root);
    assert.equal(labels.length, 4);
    assert.match(labels[0], /^Owner1 · Everything/);
    assert.match(labels[1], /^Admins2 · Invite people/);
    assert.match(labels[2], /^Billing3 · 1 invite · Invoices/);
    assert.match(labels[3], /^Members4 · 1 invite · Create and send/);
    const owner = root.querySelector('[aria-label="Owner"]');
    assert.equal(owner.querySelectorAll('input[type="checkbox"]').length, 0);
    assert.ok(root.querySelector('input[aria-label="Select all in Members"]'));
  });

  test("Tomás is selected: 1 selected, Move to role and Remove in the toolbar; Members is indeterminate", async () => {
    const root = await mount();
    assert.match(root.querySelector('[role="status"]').textContent, /1 selected/);
    assert.ok(buttonNamed("Move to role"));
    assert.ok(buttonNamed("Remove"));
    assert.equal(root.querySelector('input[aria-label="Select all in Members"]').indeterminate, true);
  });

  test("invites: Mail icon row with who sent it, status words in Badges", async () => {
    const root = await mount();
    assert.match(root.textContent, /Invited by Marco Li · expires in 5 days/);
    assert.match(root.textContent, /Invited by Priya Shah · expired 1 Dec/);
    for (const word of ["Active", "Invited", "Inactive", "Expired"]) assert.match(root.textContent, new RegExp(word));
  });

  test("Show 2 more names the hidden people and opens them in place", async () => {
    const root = await mount();
    assert.match(root.textContent, /Omar Haddad, Yuki Tanaka/);
    await click(buttonNamed("Show 2 more"));
    assert.equal(buttonNamed("Show 2 more"), undefined);
    assert.match(groupLabels(root)[3], /^Members4 · 1 invite/);
  });

  test("Remove confirm names the person; Remove takes them off the list", async () => {
    const root = await mount({ defaultRemoveId: "lena" });
    const dialog = document.querySelector('[role="alertdialog"], [role="dialog"]');
    assert.match(dialog.textContent, /Remove Lena Fischer\?/);
    const remove = [...dialog.querySelectorAll("button")].find((b) => b.textContent.trim() === "Remove");
    await click(remove);
    assert.doesNotMatch(root.textContent, /Lena Fischer/);
  });

  test("invite Drawer: emails, Role with what it can do, Send invites is the only primary", async () => {
    await mount({ defaultInviteOpen: true });
    const dialog = document.querySelector('[role="dialog"]');
    assert.match(dialog.textContent, /Invite people/);
    assert.match(dialog.textContent, /Create and send invoices/);
    assert.ok([...dialog.querySelectorAll("button")].some((b) => b.textContent.trim() === "Send invites"));
  });

  test("A–Z drops the groups", async () => {
    const root = await mount({ defaultOrder: "name" });
    assert.equal(groupLabels(root).length, 0);
  });

  test("just you: outlined Empty with Copy invite link and Invite people, then three role Cards", async () => {
    const root = await mount({ state: "just-you" });
    assert.match(root.textContent, /It’s just you so far/);
    assert.match(root.textContent, /you have 14 left/);
    assert.ok(buttonNamed("Copy invite link"));
    assert.equal(solidPrimary(), 1);
    const roles = root.querySelector('section[aria-label="Roles at a glance"]');
    assert.deepEqual([...roles.querySelectorAll("h2")].map((el) => el.textContent), ["Admin", "Billing", "Member"]);
  });

  test("loading: skeletons, no rows", async () => {
    const root = await mount({ state: "loading" });
    assert.equal(groupLabels(root).length, 0);
    assert.match(root.textContent, /Loading people/);
    assert.match(root.textContent, /Loading seats/);
    assert.equal(buttonNamed("Move to role"), undefined, "no bulk actions while loading");
  });
});

describe("TeamMembersPattern narrow", { skip }, () => {
  test("Back to Settings, Invite people under the seats, no checkboxes, 12 people", async () => {
    const root = await mount({}, { wide: false });
    assert.ok(buttonNamed("Settings"), "Back to Settings step");
    assert.ok(document.querySelector('nav[aria-label="Settings"]') === null);
    assert.equal(root.querySelectorAll('input[type="checkbox"]').length, 0);
    assert.match(root.textContent, /12 people/);
    const seats = root.querySelector(".team-members-pattern__seats");
    assert.ok([...seats.querySelectorAll("button")].some((b) => b.textContent.trim() === "Invite people"));
    assert.equal(solidPrimary(), 1);
  });

  test("Settings goes to the index page", async () => {
    await mount({}, { wide: false });
    await click(buttonNamed("Settings"));
    assert.ok(document.querySelector('main[aria-label="Settings"]'));
  });
});
