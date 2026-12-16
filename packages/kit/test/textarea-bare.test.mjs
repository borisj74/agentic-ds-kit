/**
 * Textarea bare: off by default (bordered field unchanged); on, the bare class lands on the native
 * textarea and native behaviour (label, disabled, aria-invalid) stays. CSS keeps the host's focus ring.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let h;
let renderToStaticMarkup;
let Textarea;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Textarea } = await import("../dist/ui/Textarea/Textarea.js"));
});

const classOf = (html) => (/class="([^"]*)"/.exec(html)?.[1].split(" ") ?? []).map((name) => name.replace(/^_|_[a-z0-9]+_\d+$/g, ""));

describe("Textarea bare", () => {
  test("default stays the bordered field", () => {
    const html = renderToStaticMarkup(h(Textarea, { id: "t" }));
    assert.ok(!classOf(html).includes("bare"));
  });

  test("bare adds the bare class and keeps native attributes", () => {
    const html = renderToStaticMarkup(h(Textarea, { id: "t", bare: true, disabled: true, error: true, placeholder: "Note" }));
    assert.ok(classOf(html).includes("bare"));
    assert.ok(classOf(html).includes("textarea"));
    assert.match(html, /disabled=""/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /placeholder="Note"/);
  });

  test("bare CSS drops the edge and focus ring but no other state", () => {
    const css = readFileSync(new URL("../ui/Textarea/Textarea.module.css", import.meta.url), "utf8");
    const block = css.slice(css.indexOf(".bare.bare {"));
    assert.match(block, /border: 0/);
    assert.match(block, /background-color: transparent/);
    assert.match(block, /resize: none/);
    assert.match(block, /outline: none/);
  });

  test("the contract lists bare, default false", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/textarea.json", import.meta.url), "utf8"));
    assert.deepEqual({ type: contract.props.bare.type, default: contract.props.bare.default }, { type: "boolean", default: false });
  });
});
