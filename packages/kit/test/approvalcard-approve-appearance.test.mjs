/**
 * ApprovalCard approveAppearance: solid by default (the view's one solid primary); outline turns Approve into an
 * outline neutral Button with the same Check icon and keys, for a card inline on a page that already has its
 * solid primary. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let React;
let renderToStaticMarkup;
let ApprovalCard;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ApprovalCard } = await import("../dist/ui/ApprovalCard/ApprovalCard.js"));
});

const base = {
  title: "Retry PR-2291 on the backup processor",
  risk: "high",
  action: { kind: "command", command: "payments retry-run PR-2291 --processor backup --only-unsent", target: "Stripe · backup" },
  onApprove: () => {},
  onDeny: () => {},
};
const render = (props = {}) => renderToStaticMarkup(React.createElement(ApprovalCard, { ...base, ...props }));
const approveTag = (html) => html.match(/<button[^>]*aria-keyshortcuts="Meta\+Enter Control\+Enter"[^>]*>/)?.[0] ?? "";
const solidPrimaries = (html) => [...html.matchAll(/<button[^>]*class="[^"]*solid[^"]*primary[^"]*"[^>]*>/gi)].length;

describe("ApprovalCard approveAppearance", () => {
  test("default: Approve is the one solid primary", () => {
    const html = render();
    assert.match(approveTag(html), /solid/);
    assert.equal(solidPrimaries(html), 1);
  });

  test("outline: Approve is outline neutral with its keys; no solid primary in the card", () => {
    const html = render({ approveAppearance: "outline" });
    const tag = approveTag(html);
    assert.ok(tag, "Approve keeps ⌘/Ctrl+Enter");
    assert.match(tag, /outline/);
    assert.doesNotMatch(tag, /solid/);
    assert.equal(solidPrimaries(html), 0);
    assert.ok(html.includes(">Approve<"));
    assert.ok(html.includes(">Deny<"));
  });

  test("outline in compact and callout too", () => {
    for (const variant of ["compact", "callout"]) {
      assert.equal(solidPrimaries(render({ variant, approveAppearance: "outline" })), 0, variant);
      assert.equal(solidPrimaries(render({ variant })), 1, variant);
    }
  });
});
