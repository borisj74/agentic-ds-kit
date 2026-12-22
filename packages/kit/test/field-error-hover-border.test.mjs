/**
 * An invalid NumberInput, Combobox, MultiSelect, TagInput or unchecked radio keeps its danger border on hover.
 * Uses jsdom with the built kit CSS (dist/*.kit.css). jsdom drops var() colours and cannot hover, so
 * `winner()` picks the declaration a browser would: the matching rule with the highest specificity,
 * then the later one. `state` names the pseudo-class the pointer would add. Runs against the built
 * kit (dist); `npm test` builds first.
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

const NAMES = ["NumberInput", "Combobox", "MultiSelect", "TagInput", "RadioGroup"];
const OPTIONS = [{ value: "a", label: "A" }];

let dom;
let h;
let act;
let createRoot;
const kit = {};
const mounted = [];

before(async () => {
  if (skip) return;
  const css = ["shared/controls", ...NAMES.map((name) => `${name}/${name}`)]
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
  for (const name of NAMES) kit[name] = (await import(`../dist/ui/${name}/${name}.js`))[name];
});

after(() => {
  for (const root of mounted.splice(0)) act(() => root.unmount());
  dom?.window.close();
});

async function render(name, props) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  mounted.push(root);
  await act(async () => root.render(h(kit[name], { id: `f${mounted.length}`, ariaLabel: "Field", ...props })));
  return host;
}

/** Specificity of the simple compound selectors these sheets use: classes, attributes, pseudo-classes. */
function weight(selector) {
  return (selector.replace(/:not\(/g, "(").match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) ?? []).length;
}

/** The value of `prop` a browser would use on `el`, with `state` (":hover") applied. */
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

const FIELDS = [
  ["NumberInput", {}],
  ["Combobox", { options: OPTIONS }],
  ["MultiSelect", { options: OPTIONS }],
  ["TagInput", {}],
];

for (const [name, props] of FIELDS) {
  describe(`invalid ${name} keeps the danger border on hover`, { skip }, () => {
    const shell = async (extra) => (await render(name, { ...props, ...extra })).querySelector("input").parentElement;

    test("hovered: danger border; valid turns strong", async () => {
      assert.equal(winner(await shell({ error: true }), "border-color", ":hover"), DANGER);
      assert.equal(winner(await shell({}), "border-color", ":hover"), "var(--border-strong)");
    });

    test("disabled and invalid: hover keeps the disabled border", async () => {
      const el = await shell({ error: true, disabled: true });
      assert.equal(winner(el, "border-color", ":hover"), "var(--border-disabled)");
    });
  });
}

describe("invalid RadioGroup keeps the danger border on hover", { skip }, () => {
  const circle = async (extra) => {
    const host = await render("RadioGroup", { legend: "Plan", options: OPTIONS, ...extra });
    return host.querySelector("input").nextElementSibling;
  };

  test("unchecked and hovered: danger border; valid turns strong", async () => {
    assert.equal(winner(await circle({ error: "Pick one" }), "border-color", ":hover"), DANGER);
    assert.equal(winner(await circle({}), "border-color", ":hover"), "var(--border-strong)");
  });

  test("checked and hovered: keeps the darker danger border", async () => {
    const el = await circle({ error: "Pick one", value: "a" });
    assert.equal(winner(el, "border-color", ":hover"), "var(--action-danger-hover)");
  });
});
