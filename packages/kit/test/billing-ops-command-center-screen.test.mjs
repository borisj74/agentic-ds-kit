/**
 * BillingOpsCommandCenterScreen: the landmarks and h1, the range, the one solid primary (Retry failed
 * runs or New invoice), the four KPI Scorecards, the queue with severity in words, group totals and the
 * All / Agent ready filter, proposals under their rows (a failed run's ApprovalCard in place with an
 * outline Approve, strips with named Review buttons), the incident Alert and the Affected group, the
 * chart and activity rail, and the all clear, approvals cleared, loading and error states. Runs against the built kit (dist): build first (npm run
 * build -w agentic-ds-kit). CSS imports are stubbed so the pieces render on the server with
 * react-dom/server.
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

let React;
let renderToStaticMarkup;
let BillingOpsCommandCenterScreen;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ BillingOpsCommandCenterScreen } = await import("../dist/ui/BillingOpsCommandCenterScreen/BillingOpsCommandCenterScreen.js"));
  SAMPLE = await import("../dist/ui/BillingOpsCommandCenterScreen/billingOps.sample.js");
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(BillingOpsCommandCenterScreen, props));
const count = (out, needle) => out.split(needle).length - 1;
const solidPrimaries = (out) => [...out.matchAll(/<button[^>]*class="[^"]*solid[^"]*primary[^"]*"[^>]*>/gi)].length;

describe("BillingOpsCommandCenterScreen", () => {
  test("own main, h1, the app nav and the chart and activity rail", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Billing operations"/);
    assert.match(out, /<h1[^>]*>Billing operations<\/h1>/);
    assert.match(out, /aria-label="App"/);
    assert.match(out, /<aside[^>]*aria-label="Cash and agent activity"/);
  });

  test("range: a Date range radiogroup with Today, 7d and 30d; 30d by default", () => {
    const out = render();
    assert.match(out, /role="radiogroup"[^>]*aria-label="Date range"|aria-label="Date range"[^>]*role="radiogroup"/);
    for (const label of [">Today<", ">7d<", ">30d<"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes("Month to date"));
  });

  test("runs failed: Retry failed runs is the one solid primary", () => {
    const out = render();
    assert.ok(out.includes("Retry failed runs (3)"));
    assert.ok(!out.includes(">New invoice<"));
    assert.equal(solidPrimaries(out), 1);
  });

  test("no failed runs: New invoice is the one solid primary", () => {
    const attention = SAMPLE.SAMPLE_BILLING_OPS_ATTENTION.filter((item) => item.kind !== "failed-run");
    const out = render({ attention });
    assert.ok(out.includes(">New invoice<"));
    assert.ok(!out.includes("Retry failed runs"));
    assert.equal(solidPrimaries(out), 1);
  });

  test("KPIs: Billed, Collected, Overdue, Failed payments with the month-to-date sample", () => {
    const out = render();
    for (const label of ["Billed", "Collected", "Overdue", "Failed payments"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes("$1.24M"));
    assert.ok(out.includes("$186K"));
    assert.ok(out.includes("42 invoices"));
  });

  test("KPIs: four equal Scorecards in one Key figures strip, Overdue first with the oldest account", () => {
    const out = render();
    assert.ok(out.includes('aria-label="Key figures"'));
    assert.ok(!out.includes('aria-label="More figures"'));
    assert.ok(out.includes("42 invoices · oldest 41 days late"));
    assert.ok(out.includes("3 runs"));
    assert.ok(out.includes("$486,700 not charged"));
    assert.ok(out.includes("vs October"));
    assert.ok(out.indexOf(">Overdue<") < out.indexOf(">Billed<"), "Overdue leads");
    assert.ok(out.indexOf(">Collected<") < out.indexOf(">Failed payments<"));
  });

  test("range today: the KPIs and subtitle follow", () => {
    const out = render({ range: "today" });
    assert.ok(out.includes("$48.2K"));
    assert.ok(out.includes("Today so far"));
  });

  test("queue: title, money at risk, groups with totals and severity in words", () => {
    const out = render();
    assert.ok(out.includes("10 items need a person"));
    assert.ok(out.includes("$603,300 at risk · agents have a fix ready for 5"));
    for (const total of ["$486,700", "$29,450", "$87,150"]) assert.ok(out.includes(total), total);
    for (const group of ["Failed runs", "Disputes", "Overdue accounts"]) assert.ok(out.includes(group), group);
    for (const word of [">Critical<", ">High<", ">Medium<"]) assert.ok(out.includes(word), word);
    assert.ok(out.includes("$412,800"));
    assert.ok(!out.includes("Affected by"));
  });

  test("incident: a danger Alert with View run and an Affected group", () => {
    const incident = {
      runId: "run-2291",
      title: "Payment run PR-2291 failed",
      description: "The card processor timed out.",
      affectedIds: ["run-2291", "overdue-kestrel"],
    };
    const out = render({ incident });
    assert.ok(out.includes("Payment run PR-2291 failed"));
    assert.ok(out.includes(">View run<"));
    assert.ok(out.includes("Affected by PR-2291"));
    assert.ok(out.includes("Run failed"));
    assert.equal(solidPrimaries(out), 1);
  });

  test("queue filter: All 10 and Agent ready 5 in a radiogroup", () => {
    const out = render();
    assert.match(out, /role="radiogroup"[^>]*aria-label="Show"|aria-label="Show"[^>]*role="radiogroup"/);
    assert.ok(out.includes(">All 10<"));
    assert.ok(out.includes(">Agent ready 5<"));
  });

  test("proposals: the failed run's ApprovalCard in place with an outline Approve, four strips with named Review", () => {
    const out = render();
    assert.ok(out.includes("Retry PR-2291 on the backup processor"));
    assert.ok(out.includes("payments retry-run PR-2291 --processor backup --only-unsent"));
    assert.ok(out.includes("Stripe · backup"));
    assert.ok(out.includes("the 776 already sent are skipped"));
    assert.ok(out.includes("Payments agent · 08:02"));
    assert.ok(out.includes(">Approve<"));
    assert.equal(solidPrimaries(out), 1, "Approve is outline; the header keeps the one solid primary");
    assert.equal(count(out, ">Review<"), 4);
    assert.ok(out.includes(">Review Pause dunning for Acme Logistics while the dispute is open?<"));
    assert.ok(out.includes("Dunning agent asks: Pause dunning for Acme Logistics while the dispute is open?"));
    assert.ok(out.includes("High risk"));
    assert.ok(out.includes("Low risk"));
    assert.ok(out.includes("Reply due in 6 days"));
  });

  test("an approval with no queue row goes in a Waiting on you group", () => {
    const approvals = [...SAMPLE.SAMPLE_BILLING_OPS_APPROVALS, { ...SAMPLE.SAMPLE_BILLING_OPS_APPROVALS[1], id: "ap-free", attentionId: undefined, title: "Close the October books?" }];
    const out = render({ approvals });
    assert.ok(out.includes("Waiting on you"));
    assert.ok(out.includes(">Review Close the October books?<"));
    assert.ok(out.includes(">Agent ready 6<"));
  });

  test("chart: Billed and collected with the finding and the source line (the gap band draws on the client)", () => {
    const out = render();
    assert.ok(out.includes("Billed and collected · month to date"));
    assert.ok(out.includes("Collected trails billed by $190K"));
    assert.ok(out.includes("Billed $1.24M · Collected $1.05M · Gap $190K"));
    assert.ok(out.includes("PR-2291 holds $412,800 of charges that would close the gap."));
  });

  test("Agent activity: the agents' steps", () => {
    const out = render();
    assert.ok(out.includes("Agent activity"));
    assert.ok(out.includes("Since 06:00 · 4 today, 1 last night"));
    assert.ok(out.includes("Stopped PR-2291 after the processor timed out"));
  });

  test("all clear: Empty in the queue, no filter; New invoice is the primary", () => {
    const out = render({ attention: [], approvals: [] });
    assert.ok(out.includes("All clear today"));
    assert.ok(!out.includes(">All 10<"));
    assert.equal(count(out, ">Review<"), 0);
    assert.equal(solidPrimaries(out), 1);
  });

  test("approvals cleared: no proposals under rows and no filter; the queue stays", () => {
    const approvals = SAMPLE.SAMPLE_BILLING_OPS_APPROVALS.map((approval) => ({ ...approval, status: "approved" }));
    const out = render({ approvals });
    assert.ok(out.includes("10 items need a person"));
    assert.ok(!out.includes("agents have a fix ready"));
    assert.ok(!out.includes(">Agent ready"));
    assert.ok(!out.includes("payments retry-run"));
    assert.equal(count(out, ">Review<"), 0);
  });

  test("loading: main is busy and the primary is disabled", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(!out.includes("need a person"));
    assert.match(out, /<button[^>]*disabled=""[^>]*>[\s\S]*?Retry failed runs/);
  });

  test("error: LoadError with the reference, no page body", () => {
    const out = render({ error: { title: "We couldn't load billing data", reference: "REQ-7F3A" }, onRetry: () => undefined });
    assert.ok(out.includes("REQ-7F3A"));
    assert.ok(!out.includes("need a person"));
    assert.match(out, /<h1[^>]*>Billing operations<\/h1>/);
  });

  test("incident: the Run failed Badge is not dropped on phones (Scorecard wraps it)", () => {
    const src = readFileSync(new URL("../ui/BillingOpsCommandCenterScreen/BillingOpsCommandCenterScreen.tsx", import.meta.url), "utf8");
    assert.match(src, /incident && metric\.id === "failed" \? \{ badge: "Run failed"/);
    assert.doesNotMatch(src, /metric\.id === "failed" && !phone/);
  });
});
