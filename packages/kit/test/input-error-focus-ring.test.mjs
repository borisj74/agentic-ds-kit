/**
 * An invalid Input keeps its danger border and ring on focus and hover.
 * Uses jsdom with the built kit CSS (dist/*.kit.css). jsdom drops var() colours and cannot hover, so
 * `winner()` picks the declaration a browser would: the matching rule with the highest specificity,
 * then the later one. `state` names the pseudo-class the pointer or keyboard would add. Runs against
 * the built kit (dist); `npm test` builds first.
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
let Input;
const mounted = [];

before(async () => {
  if (skip) return;
  const css = ["shared/controls", "Input/Input"]
    .map((name) => readFileSync(new URL(`../dist/ui/${name}.kit.css`, import.meta.url), "utf8"))
    .join("\n");
  dom = new JSDOM(`<!doctype html><html><head><style>${css}</style></head><body></body></html>`, {
    pretendToBeVisual: true,
    url: "http://localhost/",
  });
  const { window } = dom;
  for (const key of ["window", "document", "navigator", "HTMLElement", "Node", "Element", "Event"]) {
    Object.defineProperty(globalThis, key, {
      value: key === "window" ? window : window[key],
      configurable: true,
      writable: true,
    });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  ({ Input } = await import("../dist/ui/Input/Input.js"));
});

after(() => {
  for (const root of mounted.splice(0)) act(() => root.unmount());
  dom?.window.close();
});

/** Renders an Input and returns its field shell (the element that draws border and ring). */
async function shell(props) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  mounted.push(root);
  await act(async () => root.render(h(Input, { id: `f${mounted.length}`, ariaLabel: "Amount", ...props })));
  return host.querySelector("input").parentElement;
}

/** Specificity of the simple compound selectors these two sheets use: classes, attributes, pseudo-classes. */
function weight(selector) {
  return (selector.replace(/:not\(/g, "(").match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) ?? []).length;
}

/** The value of `prop` a browser would use on `el`, with `state` (":hover", ":focus-within") applied. */
function winner(el, prop, state) {
  let best = { weight: -1, value: "" };
  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) {
      const value = rule.selectorText && rule.style.getPropertyValue(prop);
      if (!value) continue;
      for (const selector of rule.selectorText.split(",")) {
        const probe = state ? selector.replaceAll(state, "") : selector;
        if (!el.matches(probe.trim())) continue;
        const next = weight(selector);
        if (next >= best.weight) best = { weight: next, value };
      }
    }
  }
  return best.value;
}

const DANGER = "var(--status-danger)";

describe("invalid Input keeps the danger border", { skip }, () => {
  test("focused: danger border and ring", async () => {
    const el = await shell({ error: true });
    el.querySelector("input").focus();
    assert.equal(winner(el, "border-color", ":focus-within"), DANGER);
    assert.equal(winner(el, "outline-color", ":focus-within"), DANGER);
  });

  test("focused and valid: focus colours", async () => {
    const el = await shell({});
    el.querySelector("input").focus();
    assert.equal(winner(el, "border-color", ":focus-within"), "var(--border-focus)");
    assert.notEqual(winner(el, "outline-color", ":focus-within"), DANGER);
  });

  test("hovered: danger border; valid turns strong", async () => {
    assert.equal(winner(await shell({ error: true }), "border-color", ":hover"), DANGER);
    assert.equal(winner(await shell({}), "border-color", ":hover"), "var(--border-strong)");
  });

  test("demo hover and focus match the real states", async () => {
    assert.equal(winner(await shell({ error: true, demo: "hover" }), "border-color"), DANGER);
    const focus = await shell({ error: true, demo: "focus" });
    assert.equal(winner(focus, "border-color"), DANGER);
    assert.equal(winner(focus, "outline-color"), DANGER);
  });

  test("disabled and invalid: hover keeps the disabled border", async () => {
    const el = await shell({ error: true, disabled: true });
    assert.equal(winner(el, "border-color", ":hover"), "var(--border-disabled)");
  });

  test("joined Input: the field shell takes the danger border and ring", async () => {
    const el = await shell({ error: true, action: "copy" });
    assert.equal(winner(el, "border-color", ":focus-within"), DANGER);
    assert.equal(winner(el, "border-color", ":hover"), DANGER);
  });
});
