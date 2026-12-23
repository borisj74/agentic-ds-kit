/**
 * The fields built on shared/controls.module.css lay out the same whatever order their stylesheet and the
 * shared one load in. Uses jsdom with the built kit CSS (dist/*.kit.css); `npm test` builds first.
 * TimePicker's width is left out on purpose: only its display is order-proof, so a className can set the width.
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

const CONTROLS = "shared/controls";
const SIZES = ["sm", "md", "lg"];
const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

const row = (display) => () => ({ display, alignItems: "center", width: "100%" });
/** Combobox and MultiSelect set their own line height per size, over the shared one. */
const sizedRow = (props) => ({
  ...row("flex")(),
  lineHeight: props.size === "lg" ? "var(--type-line-ui-md)" : "var(--type-line-ui-sm)",
});

const FIELDS = {
  Input: { props: { ariaLabel: "Amount", iconStart: "Search" }, expected: row("inline-flex"), extra: { "joined to an action": { action: "copy" } } },
  DatePicker: { props: { defaultValue: "2026-11-13" }, expected: row("inline-flex") },
  DateRangePicker: { props: { defaultValue: { start: "2026-11-01", end: "2026-11-13" } }, expected: row("inline-flex") },
  DateTimePicker: { props: { defaultValue: { date: "2026-11-13", time: "09:30" } }, expected: row("inline-flex") },
  TimePicker: { props: { defaultValue: "09:30" }, sizes: ["sm", "md"], expected: () => ({ display: "inline-flex", alignItems: "center" }) },
  Combobox: { props: { options: OPTIONS, ariaLabel: "Letter" }, expected: sizedRow },
  MultiSelect: { props: { options: OPTIONS, defaultValue: ["a", "b"], ariaLabel: "Letters" }, expected: sizedRow },
  TagInput: { props: { defaultValue: ["a", "b"], ariaLabel: "Tags" }, expected: row("flex") },
};

let React;
let render;
const kit = {};

before(async () => {
  if (skip) return;
  React = await import("react");
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  for (const name of Object.keys(FIELDS)) kit[name] = (await import(`../dist/ui/${name}/${name}.js`))[name];
});

const readCss = (name) => readFileSync(new URL(`../dist/ui/${name}.kit.css`, import.meta.url), "utf8");

/** Load the stylesheets in the given order around the markup and read the element's computed style. */
function computed(order, html, find, keys) {
  const css = order.map(readCss).join("\n");
  const { window } = new JSDOM(`<!doctype html><html><head><style>${css}</style></head><body>${html}</body></html>`);
  const element = find(window.document);
  assert.ok(element, "element found");
  const style = window.getComputedStyle(element);
  const result = Object.fromEntries(keys.map((key) => [key, style[key]]));
  window.close();
  return result;
}

/** The element carrying the shared control class: the field's shell, or the date pickers' trigger. */
const shell = (document) => document.querySelector('[class*="controlSm"], [class*="controlMd"], [class*="controlLg"]');

for (const [name, { props: base, sizes = SIZES, expected, extra }] of Object.entries(FIELDS)) {
  describe(`${name} layout does not depend on stylesheet order`, { skip }, () => {
    const cases = {
      ...Object.fromEntries(sizes.map((size) => [size, { size }])),
      "invalid": { size: "md", error: true },
      "disabled": { size: "md", disabled: true },
      ...extra,
    };
    const own = `${name}/${name}`;
    for (const [orderName, order] of Object.entries({ "controls first": [CONTROLS, own], "controls last": [own, CONTROLS] })) {
      for (const [caseName, props] of Object.entries(cases)) {
        test(`${orderName}: ${caseName}`, () => {
          const html = render(React.createElement(kit[name], { id: "field", ...base, ...props }));
          const want = expected(props);
          assert.deepEqual(computed(order, html, shell, Object.keys(want)), want);
        });
      }
    }
  });
}

/** The popover and sheet only exist once open, so mount the picker, open it and keep its markup. */
async function openRangePickerHtml(narrow) {
  const { window } = new JSDOM("<!doctype html><html><body><div id='app'></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia = (media) => ({ matches: narrow && media.includes("40rem"), media, addEventListener() {}, removeEventListener() {} });
  const names = ["document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Element", "Event", "KeyboardEvent", "MouseEvent", "ResizeObserver", "matchMedia"];
  const globals = { window, IS_REACT_ACT_ENVIRONMENT: true };
  for (const key of names) globals[key] = window[key];
  for (const key of ["getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) globals[key] = window[key].bind(window);
  const saved = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { createRoot } = await import("react-dom/client");
    const root = createRoot(window.document.getElementById("app"));
    await React.act(async () => root.render(React.createElement(kit.DateRangePicker, { id: "range" })));
    await React.act(async () => window.document.getElementById("range").click());
    const html = window.document.body.innerHTML;
    await React.act(async () => root.unmount());
    return html;
  } finally {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    window.close();
  }
}

describe("DateRangePicker typed dates keep their width in any stylesheet order", { skip }, () => {
  const own = "DateRangePicker/DateRangePicker";
  const orders = {
    "picker last": [CONTROLS, "Input/Input", own],
    "picker first": [own, "Input/Input", CONTROLS],
  };
  const typed = (document) => document.querySelector('input[aria-label="Start date"]').parentElement;
  for (const [orderName, order] of Object.entries(orders)) {
    test(`${orderName}: popover`, async () => {
      assert.deepEqual(computed(order, await openRangePickerHtml(false), typed, ["width"]), { width: "calc(var(--space-16) * 2)" });
    });
    test(`${orderName}: bottom sheet`, async () => {
      assert.deepEqual(computed(order, await openRangePickerHtml(true), typed, ["width"]), { width: "auto" });
    });
  }
});
