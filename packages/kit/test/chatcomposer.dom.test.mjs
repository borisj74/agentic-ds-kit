/**
 * ChatComposer: one sheet (tray chips, a bare Textarea, the sm toolbar inside), the working state
 * (faint edge, resting controls, Stop in Send's place), the Mode menu, send details, and Chat
 * rendering it. SSR through the CSS stub, then jsdom for keys and live changes.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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
let renderToStaticMarkup;
let Chat;
let ChatComposer;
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
    HTMLTextAreaElement: window.HTMLTextAreaElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
    PointerEvent: window.PointerEvent ?? window.MouseEvent,
    MutationObserver: window.MutationObserver,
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
  setReducedMotion(false);
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

function setReducedMotion(reduce) {
  dom.window.matchMedia = (query) => ({
    matches: reduce && query.includes("reduce"),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  globalThis.matchMedia = dom.window.matchMedia;
}


before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  if (!skip) {
    installDom();
    ({ createRoot } = await import("react-dom/client"));
  }
  ({ ChatComposer } = await import("../dist/ui/ChatComposer/ChatComposer.js"));
  ({ Chat } = await import("../dist/ui/Chat/Chat.js"));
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

const MODELS = [{ id: "sonnet", name: "Sonnet 5.5" }];
const MENTIONS = [{ id: "forecast", label: "Q3 forecast.xlsx", kind: "file" }];
const FILES = [{ id: "csv", name: "q3-revenue.csv", size: 1, status: "done" }];
const render = (props) => renderToStaticMarkup(h(ChatComposer, props));
const cls = (name) => new RegExp(`class="[^"]*_${name}_[a-z0-9]+_\\d+`, "g");

async function type(container, text) {
  const textarea = container.querySelector("textarea");
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
  await act(async () => {
    textarea.focus();
    setter.call(textarea, text);
    textarea.setSelectionRange(text.length, text.length);
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

async function key(container, name) {
  await act(async () => {
    container.querySelector("textarea").dispatchEvent(new window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  });
}

describe("ChatComposer on the server", () => {
  test("one sheet: a bare Textarea, tray chips and the toolbar inside it", () => {
    const html = render({ attachments: FILES, onAttach: () => {}, context: { label: "MRR" }, defaultMode: "plan", models: MODELS, model: "sonnet" });
    assert.match(html, /^<form/);
    assert.equal((html.match(cls("sheet")) ?? []).length, 1, "one sheet");
    assert.match(html, /<textarea[^>]*class="[^"]*_bare_/);
    assert.match(html, /placeholder="What should the plan cover\?"/);
    assert.equal((html.match(cls("chip")) ?? []).length, 2, "context and the file are tray chips");
    assert.match(html, /aria-label="Attach files"/);
    assert.match(html, />Plan</);
    assert.match(html, />Sonnet 5\.5</);
    assert.match(html, /<button[^>]*type="submit"[^>]*aria-label="Ask for a plan"|<button[^>]*aria-label="Ask for a plan"[^>]*type="submit"/);
    assert.doesNotMatch(html, cls("working"));
  });

  test("Send is disabled while empty and while a file uploads", () => {
    assert.match(render({}), /<button[^>]*type="submit"[^>]*disabled=""/);
    const uploading = render({ defaultValue: "Hi", attachments: [{ ...FILES[0], status: "uploading", progress: 40 }] });
    assert.match(uploading, /q3-revenue\.csv · 40%/);
    assert.match(uploading, /<button[^>]*type="submit"[^>]*disabled=""/);
  });

  test("working: faint edge, Working…, resting controls, Stop in Send's place", () => {
    const html = render({ onAttach: () => {}, defaultMode: "plan", models: MODELS, model: "sonnet", isThinking: true, onStop: () => {} });
    assert.match(html, cls("working"));
    assert.match(html, /placeholder="Working…"/);
    assert.match(html, /<textarea[^>]*disabled=""/);
    assert.match(html, /<fieldset[^>]*disabled=""/);
    assert.doesNotMatch(html, /type="submit"/, "no Send while working");
    assert.match(html, />Stop</);
    assert.doesNotMatch(html, /_solid_/, "no solid primary in view");
  });

  test("thinking without onStop keeps Send and the field", () => {
    const html = render({ isThinking: true, defaultValue: "Hi" });
    assert.match(html, /type="submit"/);
    assert.doesNotMatch(html, cls("working"));
  });

  test("composerLabel names the field; context describes it", () => {
    const html = render({ composerLabel: "Ask about revenue", context: { label: "MRR" } });
    const id = /<label for="([^"]+)"[^>]*>Ask about revenue<\/label>/.exec(html)?.[1];
    assert.ok(id);
    assert.match(html, new RegExp(`<textarea[^>]*id="${id}"`));
    assert.match(html, /Asking about MRR/);
  });
});

describe("ChatComposer live", { skip }, () => {
  test("Enter sends text, tokens, files, mode and model, then clears", async () => {
    const sent = [];
    const { container } = await mount(
      h(ChatComposer, { attachments: FILES, mentions: MENTIONS, defaultMode: "plan", models: MODELS, model: "sonnet", onSend: (text, details) => sent.push([text, details]) }),
    );
    await type(container, "@Q3");
    await key(container, "Enter");
    assert.ok(container.querySelector('button[aria-label="Remove @Q3 forecast.xlsx"]'));
    await type(container, "Compare to plan");
    await key(container, "Enter");
    assert.equal(sent.length, 1);
    assert.equal(sent[0][0], "Compare to plan");
    assert.deepEqual(sent[0][1].tokens.map((token) => token.label), ["Q3 forecast.xlsx"]);
    assert.deepEqual(sent[0][1].attachments.map((file) => file.id), ["csv"]);
    assert.equal(sent[0][1].mode, "plan");
    assert.equal(sent[0][1].model, "sonnet");
    assert.equal(container.querySelector("textarea").value, "");
    assert.ok(container.querySelector('button[aria-label="Remove @Q3 forecast.xlsx"]') === null);
  });

  test("the Mode menu picks a mode, follows it and announces it", async () => {
    const changes = [];
    const { container } = await mount(h(ChatComposer, { defaultMode: "ask", onModeChange: (mode) => changes.push(mode) }));
    const trigger = container.querySelector('button[aria-haspopup="menu"]');
    await act(async () => trigger.click());
    const edit = [...document.querySelectorAll('[role="menuitemradio"]')].find((item) => item.textContent.trim() === "Edit");
    await act(async () => edit.click());
    assert.deepEqual(changes, ["edit"]);
    assert.equal(container.querySelector("textarea").getAttribute("placeholder"), "Describe the change");
    assert.equal(container.querySelector('[role="status"]').textContent, "Edit mode");
  });

  test("Stop calls onStop; Send comes back when working ends", async () => {
    let stopped = 0;
    const view = (isThinking) => h(ChatComposer, { isThinking, onStop: () => (stopped += 1), defaultValue: "Hi" });
    const { container, rerender } = await mount(view(true));
    const stop = [...container.querySelectorAll("button")].find((button) => button.textContent.trim() === "Stop");
    await act(async () => stop.click());
    assert.equal(stopped, 1);
    await rerender(view(false));
    assert.ok(container.querySelector('button[type="submit"]'));
  });

  test("Chat renders ChatComposer for its upgraded composer and sends suggestions through it", async () => {
    const sent = [];
    const { container } = await mount(
      h(Chat, { title: "Ask", messages: [], suggestions: ["What changed?"], attachments: FILES, onSend: (text, details) => sent.push([text, details]) }),
    );
    assert.ok(container.querySelector('form > div[class*="_sheet_"] textarea[class*="_bare_"]'), "Chat's composer is the ChatComposer sheet");
    const suggestion = [...container.querySelectorAll("button")].find((button) => button.textContent.trim() === "What changed?");
    await act(async () => suggestion.click());
    assert.equal(sent[0][0], "What changed?");
    assert.deepEqual(sent[0][1].attachments.map((file) => file.id), ["csv"]);
  });
});
