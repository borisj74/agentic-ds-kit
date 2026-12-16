/**
 * TaskBoard in a DOM: cards with live content (meta, body) are articles whose title is the button,
 * so the slot's buttons never nest in a button; keyboard move, Enter to open and drag stay on the
 * title. Default cards keep their single button. Uses jsdom; runs against the built kit (dist).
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
let TaskBoard;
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
    CSS: window.CSS ?? { escape: (value) => String(value).replace(/["\\]/g, "\\$&") },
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
  ({ TaskBoard } = await import("../dist/ui/TaskBoard/TaskBoard.js"));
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

async function mount(element) {
  // One view at a time.
  while (mounted.length) {
    const previous = mounted.pop();
    await act(async () => previous.unmount());
  }
  document.body.innerHTML = "";
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return { container, rerender: (next) => act(async () => root.render(next)) };
}

const COLUMNS = [
  { id: "todo", label: "To do", cardIds: ["plain", "live"] },
  { id: "doing", label: "In progress", cardIds: [] },
];
const key = (target, name) => act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true })));

function board(props = {}) {
  const calls = { moves: [], opened: [], retried: 0 };
  const cards = [
    { id: "plain", title: "Invoice PDF footer", tags: ["Invoices"], dueOn: "18 Dec", assignee: { name: "Omar Haddad", tone: "neutral" } },
    {
      id: "live",
      title: "Match November payouts",
      tone: "danger",
      meta: h("span", null, "Failed · Invoice reconciler"),
      body: h("button", { type: "button", onClick: () => (calls.retried += 1) }, "Retry from 42"),
      assignee: { name: "Invoice reconciler", kind: "agent" },
    },
  ];
  const element = h(TaskBoard, {
    title: "This week",
    columns: COLUMNS,
    cards,
    onMove: (...args) => calls.moves.push(args),
    onCardClick: (id) => calls.opened.push(id),
    ...props,
  });
  return { element, calls };
}

describe("TaskBoard cards with live content", { skip }, () => {
  test("a default card stays one button; a live card is an article with a title button and no nested buttons", async () => {
    const { element } = board();
    const { container } = await mount(element);
    const plain = container.querySelector('[data-card="plain"]');
    assert.equal(plain.tagName, "BUTTON");
    assert.equal(plain.parentElement.tagName, "LI");
    const live = container.querySelector('[data-card="live"]');
    assert.equal(live.tagName, "BUTTON");
    assert.equal(live.parentElement.tagName, "ARTICLE");
    assert.equal(live.textContent, "Match November payouts");
    assert.equal(live.parentElement.getAttribute("draggable"), "true");
    assert.equal(container.querySelectorAll("button button").length, 0, "no button inside a button");
    assert.match(live.parentElement.className, /_cardDanger_/);
    assert.ok(live.parentElement.querySelector(".lucide-bot"), "agent assignee draws the Bot avatar");
  });

  test("the slot's button takes its own click; the title opens the card", async () => {
    const { element, calls } = board();
    const { container } = await mount(element);
    const retry = [...container.querySelectorAll("button")].find((button) => button.textContent === "Retry from 42");
    await act(async () => retry.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
    assert.equal(calls.retried, 1);
    assert.deepEqual(calls.opened, []);
    const title = container.querySelector('[data-card="live"]');
    await act(async () => title.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
    assert.deepEqual(calls.opened, ["live"]);
    await key(title, "Enter");
    assert.deepEqual(calls.opened, ["live", "live"]);
  });

  test("Space, arrow and Space move a live card by keyboard", async () => {
    const { element, calls } = board();
    const { container } = await mount(element);
    const title = container.querySelector('[data-card="live"]');
    title.focus();
    await key(title, " ");
    assert.equal(container.querySelector('[data-card="live"]').getAttribute("aria-pressed"), "true");
    await key(container.querySelector('[data-card="live"]'), "ArrowRight");
    await key(container.querySelector('[data-card="live"]'), " ");
    assert.deepEqual(calls.moves, [["live", "doing", 0]]);
  });

  test("narrow stack is opt-in; the default board keeps its sideways scroll", async () => {
    const { container } = await mount(board().element);
    assert.ok(!/_stack_/.test(container.querySelector("section").className));
    const stacked = await mount(board({ narrow: "stack" }).element);
    assert.match(stacked.container.querySelector("section").className, /_stack_/);
  });
});
