/**
 * AgentsListScreen create flow: Templates opens Start a new agent, a starter opens New agent setup,
 * and Create agent hands onCreate what the user typed, adds the Draft to the Table and opens its
 * Drawer. jsdom drives the clicks. Runs against the built kit (dist).
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { after, afterEach, before, describe, mock, test } from "node:test";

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

let h;
let act;
let createRoot;
let AgentsListScreen;
let dom;
const mounted = [];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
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
  ({ AgentsListScreen } = await import("../dist/ui/AgentsListScreen/AgentsListScreen.js"));
});

async function unmountAll() {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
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

const buttons = () => Array.from(document.querySelectorAll("button"));
const button = (text) => buttons().find((b) => b.textContent.trim() === text);
const dialogTitles = () =>
  Array.from(document.querySelectorAll("[role=dialog]")).map((d) => document.getElementById(d.getAttribute("aria-labelledby"))?.textContent);

async function click(element) {
  await act(async () => element.click());
}

async function type(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

describe("AgentsListScreen create flow", { skip }, () => {
  test("Create agent passes the draft, adds a Draft row and opens its Drawer", async () => {
    const onCreate = mock.fn();
    const container = await mount(h(AgentsListScreen, { onCreate }));

    await click(button("Templates"));
    assert.deepEqual(dialogTitles(), ["Start a new agent"]);
    await click(buttons().find((b) => b.textContent.startsWith("Dunning") && b.closest("[role=dialog]")));
    assert.deepEqual(dialogTitles(), ["Dunning"]);

    const name = document.querySelector('[role=dialog] input[aria-required="true"], [role=dialog] input');
    await type(name, "Late fees");
    await click(button("Create agent"));

    assert.equal(onCreate.mock.callCount(), 1);
    const [draft] = onCreate.mock.calls[0].arguments;
    assert.equal(draft.templateId, "dunning");
    assert.equal(draft.name, "Late fees");
    assert.equal(draft.job, "Retries failed payments and sends reminders");
    assert.equal(draft.owner.name, "Alex Morgan");
    assert.equal(draft.model, "Balanced");
    assert.deepEqual(draft.permissions.map((p) => p.id), ["retry", "email", "pause"]);

    const row = Array.from(container.querySelectorAll("tbody tr")).find((tr) => tr.textContent.includes("Late fees"));
    assert.ok(row, "the new agent is in the Table");
    assert.ok(row.textContent.includes("Draft"));
    assert.deepEqual(dialogTitles(), ["Late fees"]);
  });

  test("Blank hands over no templateId and no permissions", async () => {
    const onCreate = mock.fn();
    await mount(h(AgentsListScreen, { onCreate }));
    await click(button("New agent"));
    await click(buttons().find((b) => b.textContent.startsWith("Blank") && b.closest("[role=dialog]")));
    const name = document.querySelector("[role=dialog] input");
    assert.equal(name.value, "");
    await type(name, "Late fees");
    await click(button("Create agent"));
    const [draft] = onCreate.mock.calls[0].arguments;
    assert.equal(draft.templateId, undefined);
    assert.equal(draft.permissions, undefined);
    assert.equal(draft.job, "");
  });
});

describe("AgentsListScreen cards (below --grid-breakpoint-sm)", { skip }, () => {
  test("each card has its on/off Switch and a note led by the status word; no owner, no Badge", async () => {
    const wide = window.matchMedia;
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    try {
      const onToggle = mock.fn();
      const container = await mount(h(AgentsListScreen, { onToggle }));
      assert.ok(container.querySelector("table") === null, "cards replace the Table");
      const switches = Array.from(container.querySelectorAll('[role="switch"]')).map((s) => s.getAttribute("aria-label"));
      assert.ok(switches.includes("Collections on"));
      assert.ok(switches.includes("Tax on"));
      const text = container.textContent;
      assert.ok(text.includes("Active · 12 min ago · 97% success"));
      assert.ok(text.includes("Needs attention · 2 h ago · 91% success"));
      assert.ok(text.includes("Draft · Never run"));
      assert.ok(container.querySelector('[class*="_badge_"]') === null, "cards lead with the status word, no Badge");
      assert.ok(!text.includes("Dana Whit"), "owner is left off the cards");
      assert.ok(text.includes("Never run"));
      const tax = container.querySelector('[role="switch"][aria-label="Tax on"]');
      assert.ok(tax.disabled || tax.getAttribute("aria-disabled") === "true");
      await click(container.querySelector('[role="switch"][aria-label="Collections on"]'));
      assert.deepEqual(onToggle.mock.calls[0].arguments, ["collections", false]);
    } finally {
      window.matchMedia = wide;
    }
  });
});
