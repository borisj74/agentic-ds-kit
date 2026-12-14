/**
 * ApprovalCard narrow footer: the card is its own inline-size container; below 30rem the key hint
 * hides and Deny and Approve share one row, half the width each, in DOM order (no stacking, no
 * reordering), so focus order matches what people see. Reads the source CSS and the built card.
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

const css = readFileSync(new URL("../ui/ApprovalCard/ApprovalCard.module.css", import.meta.url), "utf8");

let React;
let renderToStaticMarkup;
let ApprovalCard;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ApprovalCard } = await import("../dist/ui/ApprovalCard/ApprovalCard.js"));
});

describe("ApprovalCard narrow footer", () => {
  test("the card is a container and the narrow rule keeps one row in DOM order", () => {
    assert.match(css, /\.card \{[^}]*container: approval-card \/ inline-size;/);
    const rule = css.slice(css.indexOf("@container approval-card (max-width: 30rem)"));
    assert.ok(rule.length > 0, "narrow rule");
    const body = rule.slice(0, rule.indexOf("\n}\n"));
    assert.match(body, /\.keyHint \{\s*display: none;/);
    assert.match(body, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
    assert.doesNotMatch(body, /flex-direction|reverse|order:/, "no stacking, no reordering");
    assert.match(body, /> :last-child > :last-child > svg:first-child \{\s*display: none;/, "Approve hides its leading icon");
  });

  test("Deny comes before Approve in the DOM, and the hint carries the class the rule hides", () => {
    const out = renderToStaticMarkup(
      React.createElement(ApprovalCard, {
        title: "Promote B to live?",
        action: { kind: "command", command: "deploy b" },
        approveLabel: "Promote B",
        denyLabel: "Keep A",
      }),
    );
    assert.ok(out.indexOf("Keep A") < out.lastIndexOf("Promote B"));
    assert.match(out, /class="[^"]*keyHint[^"]*"[^>]*>⌘⏎ approve · Esc deny/);
  });
});
