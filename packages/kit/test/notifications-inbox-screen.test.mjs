/**
 * NotificationsInboxScreen: the landmarks and h1, the count line, the filters with counts, the day
 * groups, unread and needs you in words, the kind Badges, the row menus, the detail by kind, and the
 * loading, all caught up and filtered empty states. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit). CSS imports are stubbed so the pieces render on the server.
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
let NotificationsInboxScreen;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ NotificationsInboxScreen } = await import("../dist/ui/NotificationsInboxScreen/NotificationsInboxScreen.js"));
  SAMPLE = await import("../dist/ui/NotificationsInboxScreen/notificationsInbox.sample.js");
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(NotificationsInboxScreen, props));
const count = (out, needle) => out.split(needle).length - 1;

describe("NotificationsInboxScreen", () => {
  test("own main named Inbox, h1, the count line and the app nav with the unread count", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Inbox"/);
    assert.match(out, /<h1[^>]*>Inbox<\/h1>/);
    assert.ok(out.includes("12 unread · 3 need you"));
    assert.ok(out.includes('aria-label="App"'));
    assert.ok(out.includes(">12<"));
  });

  test("Mark all read and a named settings button", () => {
    const out = render();
    assert.ok(out.includes(">Mark all read<"));
    assert.ok(out.includes('aria-label="Notification settings"'));
  });

  test("filters: a search landmark, the counts in words, search and Unread only", () => {
    const out = render();
    assert.match(out, /role="search"[^>]*aria-label="Filter notifications"|aria-label="Filter notifications"[^>]*role="search"/);
    for (const label of ["All 18", "Needs you 3", "Mentions 2", "Agents 13", "Billing 4"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes('aria-label="Search notifications"'));
    assert.ok(out.includes("Unread only"));
  });

  test("list: a listbox grouped by day, unread and needs you in words, kind Badges and named menus", () => {
    const out = render();
    assert.ok(out.includes('role="listbox"'));
    for (const day of ["Today", "Yesterday", "Earlier"]) assert.ok(out.includes(`>${day}<`), day);
    assert.ok(out.includes("Unread · Needs you"));
    for (const kind of ["Approval", "Failed run", "Plan", "Mention", "Payment failed", "System"]) assert.ok(out.includes(`>${kind}<`), kind);
    assert.ok(out.includes('aria-label="Actions for Collections wants to send a final notice"'));
    assert.equal(count(out, 'role="option"'), 18);
  });

  test("nothing open: Empty with Open the newest", () => {
    const out = render();
    assert.ok(out.includes("Pick a notification"));
    assert.ok(out.includes(">Open the newest<"));
  });

  test("approval open: the h2, an ApprovalCard and the detail menu", () => {
    const out = render({ selectedId: "n-final-notice" });
    assert.match(out, /<h2[^>]*>Collections wants to send a final notice<\/h2>/);
    assert.ok(out.includes("Send a final notice to Acme Logistics?"));
    assert.ok(out.includes(">Approve<"));
    assert.ok(out.includes('aria-label="More actions for Collections wants to send a final notice"'));
  });

  test("failed run, plan, payment and mention each bring their own action", () => {
    assert.ok(render({ selectedId: "n-intake-failed" }).includes(">Open run<"));
    assert.ok(render({ selectedId: "n-refunds-plan" }).includes(">Review plan<"));
    assert.ok(render({ selectedId: "n-payment-failed" }).includes(">Open Acme Logistics<"));
    const mention = render({ selectedId: "n-dana-mention" });
    assert.ok(mention.includes("can we hold the late fee"));
    assert.ok(mention.includes("<textarea"));
  });

  test("Needs you filter shows only the 3 that wait on you", () => {
    const out = render({ filter: "needs-you" });
    assert.equal(count(out, 'role="option"'), 3);
  });

  test("filtered empty: Empty with Clear filters", () => {
    const notifications = SAMPLE.SAMPLE_NOTIFICATIONS.filter((item) => item.kind !== "mention");
    const out = render({ notifications, filter: "mentions" });
    assert.ok(out.includes("No notifications match"));
    assert.ok(out.includes(">Clear filters<"));
  });

  test("all caught up: Empty with Notification settings, no Mark all read", () => {
    const out = render({ empty: true });
    assert.ok(out.includes("all caught up"));
    assert.ok(out.includes("All caught up"));
    assert.ok(!out.includes(">Mark all read<"));
  });

  test("loading: main is busy, no count line, no rows", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(!out.includes("12 unread"));
    assert.equal(count(out, 'role="option"'), 0);
  });
});
