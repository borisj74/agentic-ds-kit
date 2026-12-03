/**
 * Gliding highlight (ui/shared/glide): one decorative layer per list that glides between rows with
 * clip-path only, jumps under reduced motion, and leaves roles, aria state and focus alone. Source
 * checks for every wired component, plus a jsdom run of Command. Runs against the built kit (dist).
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

const read = (path) => readFileSync(new URL(`../ui/${path}`, import.meta.url), "utf8");

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  JSDOM = null;
}
const skip = JSDOM ? false : "jsdom is not installed";

const WIRED = [
  "DropdownMenu/DropdownMenu.tsx",
  "Command/Command.tsx",
  "ContextMenu/ContextMenu.tsx",
  "Combobox/Combobox.tsx",
  "MultiSelect/MultiSelect.tsx",
  "DocsNav/DocsNav.tsx",
  "SideNav/SideNavBlocks.tsx",
  "AnchorNav/AnchorNav.tsx",
  "NavigationMenu/NavigationMenu.tsx",
  "ListView/ListView.tsx",
  "TreeView/TreeView.tsx",
];

describe("glide layer CSS", () => {
  const css = read("shared/glide.module.css");

  test("only clip-path, opacity and the fill colour transition, on motion tokens", () => {
    const at = css.indexOf("\n.layer {");
    const block = css.slice(at, css.indexOf("}", at));
    const transition = block.match(/transition:([^;]+);/)?.[1] ?? "";
    assert.match(transition, /clip-path var\(--motion-expand-duration\) var\(--motion-expand-easing\)/);
    assert.match(transition, /opacity var\(--motion-interaction-duration\)/);
    assert.doesNotMatch(transition, /\b(width|height|top|left|transform)\b/, "no layout or scale glide");
    assert.doesNotMatch(transition, /\d+m?s\b/, "no raw durations");
    assert.match(block, /pointer-events: none;/);
  });

  test("the layer jumps with no slide under prefers-reduced-motion", () => {
    const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
    assert.notEqual(start, -1);
    assert.match(css.slice(start), /\.layer \{\s*transition: none;/);
  });

  test("the helper keeps the corner radius true (clip-path inset round), never scales the box", () => {
    const ts = read("shared/glide.ts");
    assert.match(ts, /inset\(\$\{round\(next\.top\)\}px \$\{right\}px \$\{bottom\}px \$\{round\(next\.left\)\}px round \$\{radius\}\)/);
    assert.doesNotMatch(ts, /scale[XY]?\(/);
    assert.doesNotMatch(ts, /setAttribute\("(role|aria-|tabindex)/i, "never touches roles, aria or focus");
  });
});

describe("wired components", () => {
  for (const path of WIRED) {
    test(`${path} uses the shared glide with an aria-hidden layer`, () => {
      const source = read(path);
      assert.match(source, /import \{ useGlide \} from "\.\.\/shared\/glide";/);
      assert.match(source, /glideStyles\.layer[^>]*aria-hidden="true"/);
    });
  }

  test("SegmentedControl and Tabs keep their own indicators (no glide layer)", () => {
    assert.doesNotMatch(read("SegmentedControl/SegmentedControl.tsx"), /useGlide/);
    assert.doesNotMatch(read("Tabs/Tabs.tsx"), /useGlide/);
  });
});

describe("Command in jsdom", { skip }, () => {
  let h;
  let act;
  let createRoot;
  let Command;
  let dom;
  const mounted = [];

  before(async () => {
    const React = await import("react");
    h = React.createElement;
    act = React.act;
    ({ Command } = await import("../dist/ui/Command/Command.js"));
    dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
    const { window } = dom;
    // jsdom has no layout: give every element one client rect so rows count as visible.
    window.Element.prototype.getClientRects = function getClientRects() {
      return [{ top: 0, left: 0, width: 10, height: 10 }];
    };
    for (const [key, value] of Object.entries({
      window,
      document: window.document,
      navigator: window.navigator,
      HTMLElement: window.HTMLElement,
      Node: window.Node,
      Element: window.Element,
      Event: window.Event,
      KeyboardEvent: window.KeyboardEvent,
      MouseEvent: window.MouseEvent,
      FocusEvent: window.FocusEvent,
      PointerEvent: window.MouseEvent,
      getComputedStyle: window.getComputedStyle.bind(window),
      requestAnimationFrame: (cb) => setTimeout(cb, 0),
      cancelAnimationFrame: (id) => clearTimeout(id),
    })) {
      if (key === "window") value.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    ({ createRoot } = await import("react-dom/client"));
  });

  after(async () => {
    while (mounted.length) {
      const root = mounted.pop();
      await act(async () => root.unmount());
    }
    dom.window.close();
  });

  test("the layer is decorative and follows the highlighted row; options keep their roles and state", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    const groups = [{ items: [{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }, { id: "c", label: "Gamma" }] }];
    await act(async () => root.render(h(Command, { groups, label: "Search" })));

    const listbox = container.querySelector('[role="listbox"]');
    assert.ok(listbox.hasAttribute("data-glide"), "the list is marked live");
    const layer = listbox.firstElementChild;
    assert.equal(layer.getAttribute("aria-hidden"), "true");
    assert.equal(layer.getAttribute("role"), null);
    assert.equal(layer.getAttribute("tabindex"), null);
    assert.ok(layer.hasAttribute("data-shown"), "the layer sits on the first highlighted row");

    const options = [...listbox.querySelectorAll('[role="option"]')];
    assert.equal(options.length, 3);
    assert.deepEqual(options.map((o) => o.getAttribute("aria-selected")), ["true", "false", "false"]);

    const input = container.querySelector("input");
    await act(async () => {
      input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    });
    assert.deepEqual(options.map((o) => o.getAttribute("aria-selected")), ["false", "true", "false"]);
    assert.ok(layer.hasAttribute("data-shown"));
    assert.equal(document.activeElement === layer, false, "focus never moves to the layer");
  });
});
