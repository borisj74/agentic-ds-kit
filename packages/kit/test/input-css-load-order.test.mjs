/**
 * Input lays out its icon, text and slots in a row whatever order its stylesheet and the shared
 * controls stylesheet load in. Uses jsdom with the built kit CSS (dist/*.kit.css); `npm test` builds first.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { before, describe, test } from "node:test";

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

const ORDERS = {
  "controls first": ["shared/controls", "Input/Input"],
  "controls last": ["Input/Input", "shared/controls"],
};

const CASES = {
  "sm": { size: "sm" },
  "md": { size: "md" },
  "lg": { size: "lg" },
  "invalid": { error: true },
  "disabled": { disabled: true },
  "joined to an action": { action: "copy" },
};

let h;
let render;
let Input;

before(async () => {
  if (skip) return;
  ({ createElement: h } = await import("react"));
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ Input } = await import("../dist/ui/Input/Input.js"));
});

/** Computed style of the field shell, with the stylesheets loaded in the given order. */
function shellStyle(order, props) {
  const css = order
    .map((name) => readFileSync(new URL(`../dist/ui/${name}.kit.css`, import.meta.url), "utf8"))
    .join("\n");
  const html = render(h(Input, { id: "amount", ariaLabel: "Amount", iconStart: "Search", ...props }));
  const { window } = new JSDOM(`<!doctype html><html><head><style>${css}</style></head><body>${html}</body></html>`);
  const style = window.getComputedStyle(window.document.querySelector("input").parentElement);
  const result = { display: style.display, alignItems: style.alignItems, width: style.width };
  window.close();
  return result;
}

describe("Input layout does not depend on stylesheet order", { skip }, () => {
  for (const [orderName, order] of Object.entries(ORDERS)) {
    for (const [caseName, props] of Object.entries(CASES)) {
      test(`${orderName}: ${caseName}`, () => {
        assert.deepEqual(shellStyle(order, props), { display: "inline-flex", alignItems: "center", width: "100%" });
      });
    }
  }
});
