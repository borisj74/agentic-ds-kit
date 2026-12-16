/**
 * ApprovalCard variant="callout": the caution box inside a WorkBoard waiting card. Title, the
 * command without a "$" prompt, small Deny (Esc) and solid Approve (Check, ⌘⏎); no risk Badge, no
 * countdown. default and compact stay as they were.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

const noop = () => {};
const base = {
  variant: "callout",
  title: "Send reminder 1 to 214 customers?",
  risk: "medium",
  action: { kind: "command", command: "dunning send --step 1 --to 214" },
  onApprove: noop,
  onDeny: noop,
};
const render = (props) => renderToStaticMarkup(React.createElement(ApprovalCard, { ...base, ...props }));

describe("ApprovalCard callout", () => {
  test("shows the title, the command without a prompt and both key chips", () => {
    const html = render({});
    assert.match(html, /Send reminder 1 to 214 customers\?/);
    assert.match(html, /<code>dunning send --step 1 --to 214<\/code>/);
    assert.ok(!html.includes(">$<"), "no $ prompt");
    assert.match(html, /Esc/);
    assert.match(html, /⌘⏎/);
    assert.match(html, /lucide-check/, "Approve carries the Check icon");
  });

  test("reads the risk out with the title instead of a Badge", () => {
    const html = render({});
    assert.match(html, /, Medium risk/);
    assert.ok(!/Exact command/.test(html), "no default preview head");
  });

  test("ignores countdownSec: no timer and no auto-deny", () => {
    const html = render({ countdownSec: 30 });
    assert.ok(!/role="timer"/.test(html));
    assert.ok(!/Auto-deny/.test(html));
  });

  test("one solid Approve and an outline Deny", () => {
    const html = render({});
    assert.equal((html.match(/<button/g) ?? []).length, 2);
  });

  test("a resolved callout collapses to the resolved row like the others", () => {
    const html = render({ status: "approved", resolvedBy: "you" });
    assert.match(html, /Approved/);
    assert.ok(!/<button/.test(html));
  });
});
