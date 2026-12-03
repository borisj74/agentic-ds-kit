/**
 * Running status words: kit ShimmerText only while the step runs, plain text otherwise, and the
 * label is read once. ShimmerText keeps its text at full opacity and animates a highlight copy.
 * Runs against the built kit (dist); `npm test` builds first. CSS imports are stubbed.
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
const kit = {};

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  for (const name of ["ShimmerText", "AgentSteering", "AgentTrail"]) {
    kit[name] = (await import(`../dist/ui/${name}/${name}.js`))[name];
  }
});

/** ShimmerText instances: each renders its own visually hidden copy plus highlight layers. */
const shimmers = (html) => (html.match(/_content_[^"]*" aria-hidden="true">(?:<span[^>]*_character_[^>]*>[^<]*<span[^>]*_glint_)/g) ?? []).length;
/** Visible text with the aria-hidden layers removed: what a screen reader hears. */
function spoken(html) {
  let out = "";
  const stack = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (part.startsWith("</")) stack.pop();
    else if (part.startsWith("<")) {
      if (!part.endsWith("/>") && !/^<(br|img|input|hr|meta|link)\b/.test(part)) stack.push(/aria-hidden="true"/.test(part));
    } else if (!stack.includes(true)) out += part;
  }
  return out;
}

describe("ShimmerText highlight sweep", () => {
  test("each character carries one aria-hidden highlight copy; the text is read once", () => {
    const html = render(h(kit.ShimmerText, null, "Running"));
    assert.equal((html.match(/_glint_/g) ?? []).length, "Running".length);
    assert.equal((spoken(html).match(/Running/g) ?? []).length, 1);
  });
});

describe("running status words", () => {
  test("AgentSteering shimmers its status only while running", () => {
    assert.equal(shimmers(render(h(kit.AgentSteering, { name: "Researcher", status: "running" }))), 1);
    for (const status of ["waiting", "paused", "done", "failed"]) {
      const html = render(h(kit.AgentSteering, { name: "Researcher", status }));
      assert.equal(shimmers(html), 0, status);
    }
  });

  test("AgentTrail shimmers the running step only, and says its word once", () => {
    const steps = [
      { id: "a", label: "Read invoices", status: "done", duration: "2s" },
      { id: "b", label: "Compare months", status: "running" },
      { id: "c", label: "Write answer", status: "pending" },
    ];
    for (const variant of [undefined, "list"]) {
      const html = render(h(kit.AgentTrail, { steps, variant }));
      assert.equal(shimmers(html), 1, variant ?? "trail");
      assert.equal((spoken(html).match(/Running/g) ?? []).length, 1, variant ?? "trail");
    }
  });
});
