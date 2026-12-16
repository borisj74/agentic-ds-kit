/**
 * AgentCheckpoints in a DOM: the inline Rewind confirm takes focus, keeps Tab inside, and Escape,
 * Cancel and Rewind return focus to the Rewind button. The pager switches attempts and a new attempt
 * comes to the front. Uses jsdom (kit devDependency). Runs against the built kit (dist); CSS is stubbed.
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
let AgentCheckpoints;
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
  ({ AgentCheckpoints } = await import("../dist/ui/AgentCheckpoints/AgentCheckpoints.js"));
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


const A1 = {
  id: "a1",
  steps: [
    { id: "read", label: "Read last week digest", status: "done", duration: "0:11" },
    { id: "pull", label: "Pull invoice totals", status: "done", duration: "0:24" },
    { id: "draft", label: "Draft the summary", status: "running", timer: "0:18" },
  ],
};
const A2 = { id: "a2", branchFrom: "pull", steps: [{ id: "rewrite", label: "Rewrite the opening", status: "running", timer: "0:01" }] };
const rewindButton = (container, id) => container.querySelector(`button[id$="-rewind-${id}"]`);
const confirmPanel = (container) => container.querySelector('[role="group"][id$="-confirm"]');
const key = (target, name, init = {}) => act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, ...init })));

describe("AgentCheckpoints rewind confirm", { skip }, () => {
  test("Rewind here opens the inline confirm, moves focus into it and keeps Tab inside", async () => {
    const { container } = await mount(h(AgentCheckpoints, { title: "Digest", attempts: [A1], onRewind: () => {} }));
    const trigger = rewindButton(container, "pull");
    await act(async () => trigger.click());
    const panel = confirmPanel(container);
    assert.ok(panel, "confirm is open");
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.equal(trigger.getAttribute("aria-controls"), panel.id);
    // Cancel first, Rewind last (secondary before the main action); focus still lands on Rewind.
    const [cancel, rewind] = panel.querySelectorAll("button");
    assert.equal(rewind.textContent, "Rewind");
    assert.equal(cancel.textContent, "Cancel");
    assert.ok(document.activeElement === rewind, "focus moves to Rewind");
    await key(rewind, "Tab");
    assert.ok(document.activeElement === cancel, "Tab wraps to the first button");
    await key(cancel, "Tab", { shiftKey: true });
    assert.ok(document.activeElement === rewind, "Shift+Tab wraps to the last button");
  });

  test("Escape and Cancel close it and return focus to its Rewind button", async () => {
    const { container } = await mount(h(AgentCheckpoints, { title: "Digest", attempts: [A1], onRewind: () => {} }));
    await act(async () => rewindButton(container, "pull").click());
    await key(confirmPanel(container).querySelector("button"), "Escape");
    assert.ok(confirmPanel(container) === null, "confirm closed");
    assert.ok(document.activeElement === rewindButton(container, "pull"), "focus");

    await act(async () => rewindButton(container, "read").click());
    await act(async () => confirmPanel(container).querySelectorAll("button")[0].click());
    assert.ok(confirmPanel(container) === null, "confirm closed");
    assert.ok(document.activeElement === rewindButton(container, "read"), "focus");
  });

  test("Rewind calls onRewind with the step, and the new attempt comes to the front with focus kept", async () => {
    const calls = [];
    let attempts = [A1];
    const view = () => h(AgentCheckpoints, { title: "Digest", attempts, onRewind: (id) => calls.push(id) });
    const { container, rerender } = await mount(view());
    await act(async () => rewindButton(container, "pull").click());
    await act(async () => confirmPanel(container).querySelectorAll("button")[1].click());
    assert.deepEqual(calls, ["pull"]);
    attempts = [{ ...A1, steps: A1.steps.map((s) => (s.id === "draft" ? { ...s, status: "stopped" } : s)) }, A2];
    await rerender(view());
    assert.match(container.textContent, /Attempt 2 of 2/);
    assert.ok(container.querySelector('ol[aria-label="Attempt 1, replaced"]'));
    assert.ok(document.activeElement === rewindButton(container, "pull"), "focus stays on the checkpoint's Rewind");
  });
});

describe("AgentCheckpoints pager", { skip }, () => {
  test("Previous attempt shows attempt 1 and reports the index", async () => {
    const seen = [];
    const { container } = await mount(h(AgentCheckpoints, { title: "Digest", attempts: [A1, A2], onAttemptChange: (i) => seen.push(i) }));
    await act(async () => container.querySelector('button[aria-label="Previous attempt"]').click());
    assert.deepEqual(seen, [0]);
    assert.match(container.textContent, /Attempt 1 of 2/);
    assert.doesNotMatch(container.textContent, /Rewrite the opening/);
    assert.match(container.textContent, /Draft the summary/);
  });
});
