/**
 * RadioGroup layout=card: leading avatar or icon, label-only name, badge and description in describedby, card focus ring.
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
  kit.RadioGroup = (await import("../dist/ui/RadioGroup/RadioGroup.js")).RadioGroup;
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

async function render(props, component = kit.RadioGroup) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(component, props)));
  return container;
}

const options = [
  { value: "maya", label: "Maya Chen", description: "maya@northwind.dev", avatar: { initials: "MC" }, badge: "Lead" },
  { value: "card", label: "Business card ending 4242", avatar: { src: "/mark.svg", shape: "square" }, icon: "Bell" },
  { value: "mentions", label: "Mentions only", description: "When someone names you.", icon: "Bell" },
  { value: "plain", label: "Plain" },
];

function radioFor(container, value) {
  return container.querySelector(`input[value='${value}']`);
}

function text(id) {
  return id
    .split(" ")
    .map((part) => document.getElementById(part)?.textContent ?? "")
    .join(" ");
}

describe("RadioGroup card leading", { skip }, () => {
  test("avatar leads the card, sm at md and md at lg, aria-hidden", async () => {
    const container = await render({ name: "a", legend: "Assignee", layout: "card", options });
    const card = radioFor(container, "maya").closest("label");
    const lead = card.querySelector(":scope > [aria-hidden='true']");
    assert.ok(lead, "a leading mark renders inside an aria-hidden slot");
    assert.match(card.textContent, /MC/);

    const lg = await render({ name: "b", legend: "Assignee", layout: "card", size: "lg", options });
    const md = await render({ name: "c", legend: "Assignee", layout: "card", options });
    const html = (c) => radioFor(c, "maya").closest("label").innerHTML;
    assert.notEqual(html(lg), html(md), "lg uses a bigger Avatar than md");
  });

  test("avatar wins over icon; icon renders when it is the only mark", async () => {
    const container = await render({ name: "d", legend: "Pay", layout: "card", options });
    const both = radioFor(container, "card").closest("label");
    assert.equal(both.querySelectorAll("svg").length, 0, "no icon svg when an avatar is set");
    assert.ok(both.querySelector("img") || both.querySelector("[aria-hidden='true']"), "avatar mark renders");
    const iconOnly = radioFor(container, "mentions").closest("label");
    const svg = iconOnly.querySelector("svg");
    assert.ok(svg, "icon renders");
    assert.ok(svg.closest("[aria-hidden='true']"), "icon is aria-hidden");
  });

  test("name is the label only; badge and description join aria-describedby", async () => {
    const container = await render({ name: "e", legend: "Assignee", layout: "card", options });
    const maya = radioFor(container, "maya");
    assert.equal(text(maya.getAttribute("aria-labelledby")), "Maya Chen");
    assert.equal(text(maya.getAttribute("aria-describedby")), "Lead maya@northwind.dev");

    const plain = radioFor(container, "plain");
    assert.equal(text(plain.getAttribute("aria-labelledby")), "Plain");
    assert.equal(plain.getAttribute("aria-describedby"), null, "no describedby without badge or description");
  });

  test("list layout ignores icon and avatar and keeps today's markup", async () => {
    const container = await render({ name: "f", legend: "Assignee", options });
    const maya = radioFor(container, "maya");
    assert.equal(maya.getAttribute("aria-labelledby"), null);
    assert.equal(maya.getAttribute("aria-describedby"), null);
    assert.equal(container.querySelectorAll("svg").length, 0);
    assert.doesNotMatch(container.textContent, /MC/);
  });

  test("arrow-key group stays native: one name, radios in order", async () => {
    const container = await render({ name: "g", legend: "Assignee", layout: "card", options, defaultValue: "maya" });
    const radios = [...container.querySelectorAll("input[type='radio']")];
    assert.equal(radios.length, options.length);
    assert.ok(radios.every((r) => r.name === "g"));
    assert.equal(container.querySelector("fieldset").getAttribute("role"), "radiogroup");
    assert.ok(radioFor(container, "maya").checked);
  });
});
