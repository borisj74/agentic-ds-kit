/**
 * Input joined action (kit Button), affix (kit Select) and passwordToggle.
 * Runs against the built kit (dist); `npm test` builds first.
 */
import assert from "node:assert/strict";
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

let h;
let render;
let Input;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ Input } = await import("../dist/ui/Input/Input.js"));
});

const COUNTRY = [
  { value: "+1", label: "US +1" },
  { value: "+44", label: "UK +44" },
];

describe("Input defaults", () => {
  test("no new props: the root is the field itself, with no button and no wrapper", () => {
    const html = render(h(Input, { id: "plain", className: "mine" }));
    assert.match(html, /^<div class="[^"]*mine"/);
    assert.equal((html.match(/<div/g) || []).length, 1);
    assert.doesNotMatch(html, /<button/);
  });

  test("type=password without passwordToggle has no toggle", () => {
    const html = render(h(Input, { id: "pw", type: "password" }));
    assert.match(html, /<input[^>]*type="password"/);
    assert.doesNotMatch(html, /<button/);
  });
});

describe("Input action", () => {
  test("copy renders a kit Button named Copy, a polite live region, and a wrapper root with className", () => {
    const html = render(h(Input, { id: "link", readOnly: true, defaultValue: "https://x.test", action: "copy", className: "mine" }));
    assert.match(html, /^<div class="[^"]*_group[^"]*mine"/);
    assert.match(html, /<button[^>]*>(?:(?!<\/button>).)*<span>Copy<\/span><\/button>/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /<input[^>]*id="link"/);
  });

  test("custom action uses its label as the Button name and follows disabled and size", () => {
    const html = render(h(Input, { id: "promo", size: "sm", disabled: true, action: { label: "Apply", onClick() {} } }));
    assert.match(html, /<button[^>]*disabled=""[^>]*>.*Apply<\/span><\/button>/);
    assert.doesNotMatch(html, /aria-live/);
  });

  test("describedBy stays on the text input", () => {
    const html = render(h(Input, { id: "link", describedBy: "link-hint", action: "copy" }));
    assert.match(html, /<input[^>]*aria-describedby="link-hint"/);
    assert.equal((html.match(/aria-describedby=/g) || []).length, 1);
  });
});

describe("Input affix", () => {
  test("start affix renders a kit Select named by its ariaLabel with id {id}-affix, before the input", () => {
    const html = render(
      h(Input, { id: "phone", describedBy: "phone-hint", affix: { side: "start", ariaLabel: "Country code", options: COUNTRY, defaultValue: "+1" } }),
    );
    assert.match(html, /<button[^>]*id="phone-affix"[^>]*aria-label="Country code"/);
    assert.ok(html.indexOf('id="phone-affix"') < html.indexOf('id="phone"'), "Select comes first");
    assert.match(html, /US \+1/);
    assert.equal((html.match(/aria-describedby=/g) || []).length, 1, "only the input is described");
  });

  test("an end affix gives way to action", () => {
    const html = render(
      h(Input, { id: "x", action: "copy", affix: { side: "end", ariaLabel: "Unit", options: COUNTRY } }),
    );
    assert.doesNotMatch(html, /x-affix/);
    assert.match(html, /Copy/);
  });
});

describe("Input passwordToggle", () => {
  test("renders a Show password button with aria-pressed=false and aria-controls the input", () => {
    const html = render(h(Input, { id: "pw", type: "password", passwordToggle: true }));
    assert.match(html, /<input[^>]*type="password"/);
    assert.match(html, /<button[^>]*type="button"[^>]*aria-label="Show password"[^>]*aria-pressed="false"[^>]*aria-controls="pw"/);
    assert.match(html, /<svg[^>]*aria-hidden="true"/);
  });

  test("is ignored unless type is password", () => {
    const html = render(h(Input, { id: "t", passwordToggle: true }));
    assert.doesNotMatch(html, /<button/);
  });

  test("is disabled with the Input", () => {
    const html = render(h(Input, { id: "pw", type: "password", passwordToggle: true, disabled: true }));
    assert.match(html, /<button[^>]*disabled=""[^>]*aria-label="Show password"|<button[^>]*aria-label="Show password"[^>]*disabled=""/);
  });
});
