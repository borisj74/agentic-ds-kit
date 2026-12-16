/**
 * Chat's upgraded composer: off by default (the one-line Input stays), then attachments, modes, the
 * model chip, dictation, "/" commands and "@" mentions as tokens, Enter / Shift+Enter, and the polite
 * live region. SSR through the CSS stub, then jsdom (kit devDependency) for keys and live changes.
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

const render = (props) => renderToStaticMarkup(h(Chat, { title: "Ask", messages: [], ...props }));
const field = (container) => container.querySelector("form textarea");
const region = (container) => container.querySelector('form [role="status"]').textContent;
const sendButton = (container) => container.querySelector('form button[type="submit"]');

async function type(container, text) {
  const textarea = field(container);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
  await act(async () => {
    textarea.focus();
    setter.call(textarea, text);
    textarea.setSelectionRange(text.length, text.length);
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

async function key(container, name, init = {}) {
  await act(async () => {
    field(container).dispatchEvent(new window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }));
  });
}

const MENTIONS = [
  { id: "maya", label: "Maya Chen", kind: "person" },
  { id: "forecast", label: "Q3 forecast.xlsx", kind: "file" },
];
const COMMANDS = [{ id: "summarize", label: "summarize", hint: "Summarize the thread" }];

describe("Chat composer on the server", () => {
  test("without the new props the composer is the one-line Input it was", () => {
    const html = render({});
    assert.match(html, /<form[^>]*>(<div[^>]*>)?<input id="[^"]+" type="text"/);
    assert.doesNotMatch(html, /<textarea/);
    assert.doesNotMatch(html, /Attach files|role="radiogroup"|role="status"/);
  });

  test("the upgraded composer: one-line Textarea, named attach, Mode menu, model chip, no mic on the server", () => {
    const html = render({ onAttach: () => {}, defaultMode: "ask", models: [{ id: "a", name: "Atlas 4" }], model: "a", dictation: true });
    assert.match(html, /<textarea[^>]*rows="1"/);
    assert.match(html, /aria-label="Attach files"/);
    const modeLabel = /<span id="([^"]+)" hidden="">Mode<\/span>/.exec(html);
    assert.ok(modeLabel, "a hidden Mode label names the menu trigger");
    assert.match(html, new RegExp(`<button aria-labelledby="${modeLabel[1]} ([^"]+)" id="\\1"`), "named Mode plus the current mode");
    assert.match(html, />Ask</, "the trigger shows the current mode");
    assert.match(html, /Atlas 4/);
    assert.doesNotMatch(html, /Dictate/, "the mic waits for the client's speech check");
    assert.match(html, /<input[^>]*type="file"[^>]*hidden/);
  });

  test("the placeholder and Send's name follow the mode", () => {
    const plan = render({ mode: "plan" });
    assert.match(plan, /placeholder="What should the plan cover\?"/);
    assert.match(plan, /aria-label="Ask for a plan"/);
    const edit = render({ mode: "edit" });
    assert.match(edit, /placeholder="Describe the change"/);
    assert.match(edit, /aria-label="Send edit"/);
    const ask = render({ mode: "ask", placeholder: "Ask about revenue" });
    assert.match(ask, /placeholder="Ask about revenue"/);
    assert.match(ask, /aria-label="Send"/);
    assert.doesNotMatch(render({ mode: "ask", modes: ["ask", "plan"] }), />Edit</);
  });

  test("attachment chips: name with progress as text, Retry on error, Send off while uploading", () => {
    const html = render({
      value: "Read these",
      attachments: [
        { id: "a", name: "q3.csv", size: 10, status: "uploading", progress: 40 },
        { id: "b", name: "notes.pdf", size: 10, status: "error" },
      ],
      onAttachmentRemove: () => {},
      onAttachmentRetry: () => {},
    });
    assert.match(html, /q3\.csv · 40%/);
    assert.match(html, /aria-label="Retry notes\.pdf"/);
    assert.match(html, /aria-label="Remove notes\.pdf"/);
    assert.match(html, /<button[^>]*type="submit"[^>]*disabled=""/);
  });
});

describe("Chat composer keys and live changes", { skip }, () => {
  test("Enter sends with the details; Shift+Enter does not", async () => {
    const sent = [];
    const files = [{ id: "a", name: "q3.csv", size: 10, status: "done" }];
    const { container } = await mount(
      h(Chat, { messages: [], attachments: files, defaultMode: "plan", models: [{ id: "m", name: "Atlas" }], model: "m", onSend: (...args) => sent.push(args) }),
    );
    await type(container, "Compare Q3");
    await key(container, "Enter", { shiftKey: true });
    assert.equal(sent.length, 0);
    await key(container, "Enter");
    assert.equal(sent.length, 1);
    assert.equal(sent[0][0], "Compare Q3");
    assert.deepEqual(sent[0][1], { attachments: files, tokens: [], mode: "plan", model: "m" });
    assert.equal(field(container).value, "");
  });

  test("@ opens a listbox; Enter turns the pick into a named, removable token", async () => {
    const sent = [];
    const { container } = await mount(h(Chat, { messages: [], mentions: MENTIONS, onSend: (...args) => sent.push(args) }));
    await type(container, "Ask @Ma");
    const textarea = field(container);
    assert.equal(textarea.getAttribute("role"), "combobox");
    const list = container.querySelector('[role="listbox"]');
    assert.equal(list.getAttribute("aria-label"), "Mentions");
    assert.equal(textarea.getAttribute("aria-expanded"), "true");
    assert.ok(textarea.getAttribute("aria-activedescendant"));
    await key(container, "Enter");
    assert.ok(container.querySelector('[role="listbox"]') === null);
    assert.equal(field(container).value, "Ask ");
    assert.ok(container.querySelector('button[aria-label="Remove @Maya Chen"]'), "token has a named remove");
    assert.match(container.querySelector("form").textContent, /@Maya Chen/);
    await key(container, "Enter");
    assert.deepEqual(sent[0][1].tokens, [{ id: "maya", label: "Maya Chen", trigger: "@", kind: "person" }]);
  });

  test("/ opens Commands; Escape closes it and keeps the text", async () => {
    const { container } = await mount(h(Chat, { messages: [], commands: COMMANDS }));
    await type(container, "/sum");
    assert.equal(container.querySelector('[role="listbox"]').getAttribute("aria-label"), "Commands");
    await key(container, "Escape");
    assert.ok(container.querySelector('[role="listbox"]') === null);
    assert.equal(field(container).value, "/sum");
  });

  test("Backspace at the start of an empty field removes the last token whole", async () => {
    const { container } = await mount(h(Chat, { messages: [], commands: COMMANDS, mentions: MENTIONS }));
    await type(container, "/sum");
    await key(container, "Enter");
    await type(container, "@Q3");
    await key(container, "Enter");
    assert.ok(container.querySelector('button[aria-label="Remove /summarize"]'));
    assert.ok(container.querySelector('button[aria-label="Remove @Q3 forecast.xlsx"]'));
    await act(async () => field(container).setSelectionRange(0, 0));
    await key(container, "Backspace");
    assert.ok(container.querySelector('button[aria-label="Remove @Q3 forecast.xlsx"]') === null);
    assert.ok(container.querySelector('button[aria-label="Remove /summarize"]'));
  });

  test("the live region is quiet on first load and announces a failed upload and a mode change", async () => {
    const view = (attachments, mode = "ask") => h(Chat, { messages: [], attachments, mode });
    const { container, rerender } = await mount(view([{ id: "x", name: "old.pdf", size: 1, status: "error" }]));
    assert.equal(region(container), "", "a file that loads failed is not announced");
    await rerender(view([{ id: "a", name: "q3.csv", size: 1, status: "uploading", progress: 10 }]));
    await rerender(view([{ id: "a", name: "q3.csv", size: 1, status: "uploading", progress: 60 }]));
    assert.equal(region(container), "", "progress is silent");
    await rerender(view([{ id: "a", name: "q3.csv", size: 1, status: "error" }]));
    assert.equal(region(container), "q3.csv failed to upload");
    const trigger = [...container.querySelectorAll('button[aria-haspopup="menu"]')].find((button) =>
      button.getAttribute("aria-labelledby")?.includes(" "),
    );
    await act(async () => trigger.click());
    const plan = [...document.querySelectorAll('[role="menuitemradio"]')].find((item) => item.textContent.trim() === "Plan");
    assert.equal(plan.getAttribute("aria-checked"), "false");
    await act(async () => plan.click());
    assert.equal(region(container), "Plan mode");
  });

  test("Retry and remove call back; remove waits for the chip's exit", async () => {
    const calls = [];
    const { container } = await mount(
      h(Chat, {
        messages: [],
        attachments: [{ id: "b", name: "notes.pdf", size: 1, status: "error" }],
        onAttachmentRetry: (id) => calls.push(["retry", id]),
        onAttachmentRemove: (id) => calls.push(["remove", id]),
      }),
    );
    await act(async () => container.querySelector('button[aria-label="Retry notes.pdf"]').click());
    await act(async () => container.querySelector('button[aria-label="Remove notes.pdf"]').click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    assert.deepEqual(calls, [
      ["retry", "b"],
      ["remove", "b"],
    ]);
  });

  test("the mic hides without speech recognition and announces start and stop with it", async () => {
    const plain = await mount(h(Chat, { messages: [], dictation: true }));
    assert.ok(plain.container.querySelector('button[aria-label="Dictate"]') === null);

    const started = [];
    class Recognition {
      start() {
        started.push(this);
      }
      stop() {}
      abort() {}
    }
    window.webkitSpeechRecognition = Recognition;
    let asked = 0;
    Object.defineProperty(window.navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: () => ((asked += 1), new Promise(() => {})) },
    });
    setReducedMotion(true);
    try {
      const { container } = await mount(h(Chat, { messages: [], dictation: true }));
      await act(async () => container.querySelector('button[aria-label="Dictate"]').click());
      assert.equal(started.length, 1);
      assert.equal(region(container), "Recording started");
      assert.equal(asked, 0, "no live level under reduced motion");
      started[0].onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "hello there" } }] });
      await act(async () => {});
      assert.equal(field(container).value, "hello there");
      await act(async () => container.querySelector('button[aria-label="Stop dictation"]').click());
      assert.equal(region(container), "Recording stopped");
    } finally {
      delete window.webkitSpeechRecognition;
      setReducedMotion(false);
    }
  });

  test("Send becomes Stop while the agent runs", async () => {
    const { container } = await mount(h(Chat, { messages: [], defaultMode: "ask", isThinking: true, onStop: () => {} }));
    assert.ok(sendButton(container) === null);
    assert.ok([...container.querySelectorAll("form button")].some((button) => button.textContent.trim() === "Stop"));
  });

  test("the model chip's name is always the full model name; the Tooltip shows it only when cut off and the menu is closed", async () => {
    const models = [{ id: "s", name: "Claude Sonnet 5.5" }];
    const proto = window.Element.prototype;
    const modelButton = (container) => container.querySelector('form button[aria-haspopup="menu"]');
    const nameOf = (container) => container.querySelector(`label[for="${modelButton(container).id}"]`).textContent;
    const focusModel = async (container) => {
      await act(async () => modelButton(container).focus());
      const tip = document.querySelector('[role="tooltip"]');
      await act(async () => modelButton(container).blur());
      return tip ? tip.textContent : null;
    };

    const fits = await mount(h(Chat, { messages: [], models, model: "s" }));
    assert.equal(nameOf(fits.container), "Model: Claude Sonnet 5.5");
    assert.equal(await focusModel(fits.container), null, "no Tooltip while the name fits");

    const scroll = Object.getOwnPropertyDescriptor(proto, "scrollWidth");
    const client = Object.getOwnPropertyDescriptor(proto, "clientWidth");
    Object.defineProperty(proto, "scrollWidth", { configurable: true, get: () => 120 });
    Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => 60 });
    try {
      const cut = await mount(h(Chat, { messages: [], models, model: "s" }));
      assert.equal(nameOf(cut.container), "Model: Claude Sonnet 5.5");
      assert.equal(await focusModel(cut.container), "Claude Sonnet 5.5");
      await act(async () => modelButton(cut.container).focus());
      await act(async () => modelButton(cut.container).click());
      assert.equal(modelButton(cut.container).getAttribute("aria-expanded"), "true");
      assert.ok(document.querySelector('[role="tooltip"]') === null, "the Tooltip steps aside while the menu is open");
    } finally {
      Object.defineProperty(proto, "scrollWidth", scroll);
      Object.defineProperty(proto, "clientWidth", client);
    }
  });
});
