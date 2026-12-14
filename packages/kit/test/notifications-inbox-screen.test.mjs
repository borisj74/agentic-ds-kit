/**
 * NotificationsInboxScreen: the landmarks and h1, the count line, the filters with counts, Needs you then
 * the day groups, unread and needs you in words, the kind Badges, the row menus, open on arrival, the
 * detail by kind (an approval asks once), related notifications, and the loading, all caught up and
 * filtered empty states. Runs against the built kit (dist): build first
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
    assert.ok(out.includes("11 unread · 4 need you"));
    assert.ok(out.includes('aria-label="App"'));
    assert.ok(out.includes(">11<"));
  });

  test("Mark all read and a named settings button", () => {
    const out = render();
    assert.ok(out.includes(">Mark all read<"));
    assert.ok(out.includes('aria-label="Notification settings"'));
  });

  test("filters: a search landmark, the counts in words, search and Unread only", () => {
    const out = render();
    assert.match(out, /role="search"[^>]*aria-label="Filter notifications"|aria-label="Filter notifications"[^>]*role="search"/);
    for (const label of ["All 18", "Needs you 4", "Mentions 2", "Agents 13", "Billing 4"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes('aria-label="Search notifications"'));
    assert.ok(out.includes("Unread only"));
  });

  test("list: a listbox, Needs you first then the days, unread and needs you in words, kind Badges and named menus", () => {
    const out = render();
    assert.ok(out.includes('role="listbox"'));
    const order = ["Needs you · 4", "Today", "Yesterday", "Earlier"].map((label) => out.indexOf(`>${label}<`));
    assert.ok(order.every((at) => at > -1), "every group header");
    assert.deepEqual([...order].sort((a, b) => a - b), order, "Needs you, then Today, Yesterday, Earlier");
    assert.ok(out.includes("Needs you · Stopped at Match vendor"));
    assert.ok(out.includes('aria-label="Unread, Invoice intake failed on 3 vendor bills'));
    assert.ok(out.includes('aria-label="Collections wants to send a final notice'), "the open approval is read");
    for (const kind of ["Approval", "Failed run", "Plan", "Mention", "Payment failed", "System"]) assert.ok(out.includes(`>${kind}<`), kind);
    assert.ok(out.includes('aria-label="Actions for Collections wants to send a final notice"'));
    assert.equal(count(out, 'role="option"'), 18);
  });

  test("open on arrival: the first Needs you row opens with no mark-read", () => {
    const calls = [];
    const out = render({ onAction: (...args) => calls.push(args), onSelect: (id) => calls.push(["select", id]) });
    assert.match(out, /<h2[^>]*>Collections wants to send a final notice<\/h2>/);
    assert.ok(!out.includes("Pick a notification"));
    assert.deepEqual(calls, []);
  });

  test("closed: Empty with Open the newest", () => {
    const out = render({ selectedId: null });
    assert.ok(out.includes("Pick a notification"));
    assert.ok(out.includes(">Open the newest<"));
  });

  test("approval open: asks once, in an ApprovalCard with its eyebrow, no Badges or byline in the detail", () => {
    const out = render({ selectedId: "n-final-notice" });
    assert.match(out, /<h2[^>]*>Collections wants to send a final notice<\/h2>/);
    assert.ok(out.includes("Send a final notice to Acme Logistics?"));
    assert.ok(out.includes(">Approve<"));
    assert.ok(out.includes("Collections · Today, 09:42"));
    assert.ok(out.includes("emails Priya Shah · adds a $69.00 late fee"));
    assert.ok(out.includes('aria-label="More actions for Collections wants to send a final notice"'));
    const detail = out.slice(out.indexOf("<h2"));
    assert.match(detail, /<svg[^>]*lucide-hand[^>]*>.*?<\/svg>Needs you/, "eyebrow: the hand mark and Needs you");
    for (const word of [">Approval<", ">Mention<", ">Failed run<"]) assert.ok(!detail.slice(0, detail.indexOf("Also about")).includes(word), `no ${word} Badge in the detail`);
  });

  test("related: Also about the customer, with the count and rows that open them", () => {
    const out = render({ selectedId: "n-final-notice" });
    assert.ok(out.includes(">Also about Acme Logistics<"));
    assert.ok(out.includes("2 in your inbox"));
    assert.ok(out.includes("Dana Whit asked to hold the late fee until Priya replies"));
    assert.ok(out.includes("Card declined on INV-1049, $4,600.00"));
  });

  test("other kinds: a byline under the title", () => {
    assert.ok(render({ selectedId: "n-intake-failed" }).includes("Invoice intake · Today, 09:15"));
  });

  test("SegmentedControl carries no screen className", () => {
    const out = render();
    const group = out.match(/<div[^>]*role="radiogroup"[^>]*>/)[0];
    assert.ok(!/segments/.test(group), group);
  });

  test("failed run, plan, payment and mention each bring their own action", () => {
    assert.ok(render({ selectedId: "n-intake-failed" }).includes(">Open run<"));
    assert.ok(render({ selectedId: "n-refunds-plan" }).includes(">Review plan<"));
    assert.ok(render({ selectedId: "n-payment-failed" }).includes(">Open Acme Logistics<"));
    const mention = render({ selectedId: "n-dana-mention" });
    assert.ok(mention.includes("can we hold the late fee"));
    assert.ok(mention.includes("<textarea"));
  });

  test("Needs you filter shows only the 4 that wait on you", () => {
    const out = render({ filter: "needs-you" });
    assert.equal(count(out, 'role="option"'), 4);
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
    assert.ok(!out.includes("11 unread"));
    assert.equal(count(out, 'role="option"'), 0);
  });
});
