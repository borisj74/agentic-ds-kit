/**
 * ContextWindow compaction: Undo shows only with onUndo once compacted, the live region says only
 * "Compacted, freed N tokens" and "Compaction undone" on live changes (never on first load), the fill
 * glides only during a compaction or right after Undo, and reduced motion keeps it all static.
 * Uses jsdom (kit devDependency). Runs against the built kit (dist); CSS is stubbed.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
let ContextWindow;
const mounted = [];

function installDom() {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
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
  ({ ContextWindow } = await import("../dist/ui/ContextWindow/ContextWindow.js"));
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

const LIMIT = 200000;
const BEFORE = 171000;
const AFTER = 79000;
const segs = (messages) => [
  { id: "system", label: "System", tokens: 10000 },
  { id: "messages", label: "Messages", tokens: messages },
];
const near = (extra = {}) => h(ContextWindow, { used: BEFORE, limit: LIMIT, segments: segs(BEFORE - 10000), ...extra });
const compacting = (extra = {}) => near({ compaction: { status: "compacting", before: BEFORE }, ...extra });
const compacted = (extra = {}) =>
  h(ContextWindow, {
    used: AFTER,
    limit: LIMIT,
    segments: segs(AFTER - 10000),
    compaction: { status: "compacted", before: BEFORE, summary: "Pulled Q3 churn and drafted two sections." },
    ...extra,
  });

const status = (container) => container.querySelector('[role="status"]');
const undoButtons = (container) =>
  [...container.querySelectorAll("button")].filter((b) => b.textContent === "Undo" || b.getAttribute("aria-label") === "Undo");
const glides = (container) => /_glide_/.test(container.querySelector("section").className);

describe("ContextWindow compaction", { skip }, () => {
  test("Undo is hidden without onUndo, and while compacting", async () => {
    const { container, rerender } = await mount(compacted());
    assert.equal(undoButtons(container).length, 0, "no onUndo, no Undo");
    await rerender(compacting({ onUndo: () => {} }));
    assert.equal(undoButtons(container).length, 0, "compacting: no Undo yet");
    await mount(compacted({ compact: true }));
    assert.equal(undoButtons(document.body).length, 0, "compact without onUndo: no Undo");
  });

  test("Undo shows once compacted with onUndo: soft in the card, icon-only in compact", async () => {
    let undone = 0;
    const { container } = await mount(compacted({ onUndo: () => undone++ }));
    const [card] = undoButtons(container);
    assert.ok(card, "card has Undo");
    assert.equal(card.textContent, "Undo");
    await act(async () => card.click());
    assert.equal(undone, 1);

    const compact = await mount(compacted({ compact: true, onUndo: () => {} }));
    const [icon] = undoButtons(compact.container);
    assert.ok(icon, "compact has Undo");
    assert.equal(icon.getAttribute("aria-label"), "Undo");
    assert.equal(icon.textContent, "", "icon-only");
  });

  test("Trim oldest is the footer's outline action in every state; Undo is ghost before it", async () => {
    for (const used of [60000, BEFORE, LIMIT]) {
      const { container } = await mount(h(ContextWindow, { used, limit: LIMIT, segments: segs(used - 10000), onTrim: () => {} }));
      const trim = [...container.querySelectorAll("button")].find((b) => b.textContent === "Trim oldest");
      assert.ok(trim.closest("footer"), `Trim sits in the footer at ${used}`);
      assert.match(trim.className, /_outline_.*_neutral_|_neutral_.*_outline_/, `Trim is outline neutral at ${used}`);
    }
    const { container } = await mount(compacted({ onUndo: () => {}, onTrim: () => {} }));
    const [undo] = undoButtons(container);
    assert.match(undo.className, /_ghost_/, "Undo is ghost");
    const buttons = [...container.querySelector("footer").querySelectorAll("button")].map((b) => b.textContent);
    assert.deepEqual(buttons, ["Undo", "Trim oldest"], "Undo before Trim");
  });

  test("compacted shows freed tokens, the count before and the summary row", async () => {
    const { container } = await mount(compacted({ onUndo: () => {} }));
    const text = container.textContent;
    assert.match(text, /Freed 92,000 tokens · 46%was 171,000/);
    assert.equal(text.match(/79,000/g)?.length, 1, "the new count shows once, in the figures");
    const toggle = [...container.querySelectorAll("button")].find((b) => b.textContent === "Earlier context summarized");
    assert.ok(toggle, "summary row is a Collapsible");
    assert.equal(toggle.getAttribute("aria-expanded"), "false", "starts collapsed");
  });

  test("first load is static: empty live region, no glide, no rise", async () => {
    const { container } = await mount(compacted({ onUndo: () => {} }));
    assert.equal(status(container).textContent, "");
    assert.doesNotMatch(container.innerHTML, /_riseIn_/);
    const idle = await mount(near());
    assert.equal(glides(idle.container), false);
  });

  test("live region announces only the two compaction messages", async () => {
    const { container, rerender } = await mount(near({ onUndo: () => {} }));
    const live = status(container);
    assert.equal(live.textContent, "");
    await rerender(compacting({ onUndo: () => {} }));
    assert.equal(live.textContent, "", "compacting is not announced");
    assert.ok(glides(container), "fill glides during a compaction");
    await rerender(compacted({ onUndo: () => {} }));
    assert.equal(live.textContent, "Compacted, freed 92,000 tokens");
    assert.match(container.innerHTML, /_riseIn_/, "summary rises in on a live change");
    await rerender(near({ onUndo: () => {} }));
    assert.equal(live.textContent, "Compaction undone");
    assert.ok(glides(container), "Undo reverses the fill with a glide");
  });

  test("after Undo the glide ends, so Trim stays instant", async () => {
    const { container, rerender } = await mount(compacted());
    await rerender(near());
    assert.ok(glides(container));
    const bar = container.querySelector('[role="meter"]');
    const end = new window.Event("transitionend", { bubbles: true });
    Object.defineProperty(end, "propertyName", { value: "flex-grow" });
    await act(async () => bar.firstElementChild.dispatchEvent(end));
    assert.equal(glides(container), false);
  });

  test("compacting shimmers the label in the card and spins in compact", async () => {
    const { container } = await mount(compacting());
    assert.match(container.textContent, /Compacting context…/);
    assert.doesNotMatch(container.textContent, /Trim now/, "no near-limit advice while Trim is held");
    const bar = container.querySelector('[role="meter"]');
    const line = [...container.querySelectorAll("p")].find((p) => p.textContent.includes("Compacting context"));
    assert.ok(bar.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING, "the status sits below the bar, so the bar never moves");
    const compact = await mount(compacting({ compact: true }));
    assert.ok(compact.container.querySelector(".lucide-loader-circle"), "compact spinner");
  });
});

describe("ContextWindow compaction motion", () => {
  const css = readFileSync(new URL("../ui/ContextWindow/ContextWindow.module.css", import.meta.url), "utf8");
  const motion = readFileSync(new URL("../ui/shared/motion.module.css", import.meta.url), "utf8");
  const shimmer = readFileSync(new URL("../ui/ShimmerText/ShimmerText.module.css", import.meta.url), "utf8");

  test("the fill only glides under .glide, on a motion token", () => {
    assert.match(css, /\.glide \.segment,\s*\.glide \.rest \{\s*transition: flex-grow var\(--motion-duration-300\)/);
    assert.doesNotMatch(css.replace(/\.glide \.segment,\s*\.glide \.rest \{[^}]*\}/g, ""), /transition: flex-grow/);
  });

  test("reduced motion is static: no glide, no rise, no shimmer", () => {
    const reduced = (source) => source.split("@media (prefers-reduced-motion: reduce)").slice(1).join("");
    assert.match(reduced(css), /\.glide \.segment,\s*\.glide \.rest \{\s*transition: none;/);
    assert.match(reduced(motion), /\.riseIn,[\s\S]*?animation: none;/);
    assert.ok(reduced(shimmer).length > 0, "ShimmerText has a reduced-motion rule");
  });
});

describe("ContextWindow compact Undo fits the pill", () => {
  const css = readFileSync(new URL("../ui/ContextWindow/ContextWindow.module.css", import.meta.url), "utf8");

  test("a 24px round Button inside the 32px pill, which never clips", () => {
    const rule = css.match(/\n\.compact \.compactUndo \{([^}]*)\}/)?.[1];
    assert.ok(rule, ".compact .compactUndo rule");
    assert.match(rule, /--button-height: var\(--space-6\)/);
    assert.match(rule, /border-radius: var\(--radius-pill\)/);
    const pill = css.match(/\n\.compact \{([^}]*)\}/)?.[1];
    assert.match(pill, /height: var\(--space-8\)/);
    assert.doesNotMatch(pill, /overflow/, "no overflow on the pill, so the focus ring and tooltip show");
  });
});
