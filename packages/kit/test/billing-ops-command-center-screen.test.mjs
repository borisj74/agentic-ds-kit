/**
 * BillingOpsCommandCenterScreen: the landmarks and h1, the range, the one solid primary (Retry failed
 * runs or New invoice), the KPIs, Needs attention with severity in words, the incident Alert and the
 * Affected group, Waiting on you with named Review buttons, the activity feed, and the all clear,
 * approvals cleared, loading and error states. Runs against the built kit (dist): build first (npm run
 * build -w agentic-ds-kit). CSS imports are stubbed so the pieces render on the server with
 * react-dom/server.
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
  test("own main, h1, the app nav and the Agents rail", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Billing operations"/);
    assert.match(out, /<h1[^>]*>Billing operations<\/h1>/);
    assert.match(out, /aria-label="App"/);
    assert.match(out, /<aside[^>]*aria-label="Agents"/);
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

  test("KPIs: Overdue leads as the hero with dates and the oldest account; the rest in a strip", () => {
    const out = render();
    assert.match(out, /role="group"[^>]*aria-label="Key figures"|aria-label="Key figures"[^>]*role="group"/);
    assert.ok(out.includes("aria-label=\"More figures\""));
    assert.ok(out.includes("42 invoices · oldest 41 days late"));
    assert.ok(out.includes("Nov 3") && out.includes("Nov 30"));
    assert.ok(!out.includes("role=\"progressbar\""));
    assert.ok(!out.includes(">1 critical<"));
  });

  test("range today: the KPIs and subtitle follow", () => {
    const out = render({ range: "today" });
    assert.ok(out.includes("$48.2K"));
    assert.ok(out.includes("Today so far"));
  });

  test("Needs attention: groups and severity in words", () => {
    const out = render();
    assert.ok(out.includes("10 items need a person"));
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

  test("Waiting on you: five rows with risk in words and named Review buttons", () => {
    const out = render();
    assert.ok(out.includes("Waiting on you"));
    assert.equal(count(out, ">Review<"), 5);
    assert.ok(out.includes(">Review Retry PR-2291 on the backup processor?<"));
    assert.ok(out.includes("High risk"));
    assert.ok(out.includes("Low risk"));
  });

  test("Agent activity: the agents' steps", () => {
    const out = render();
    assert.ok(out.includes("Agent activity"));
    assert.ok(out.includes("Stopped PR-2291 after the processor timed out"));
  });

  test("all clear: Empty in Needs attention and Waiting on you; New invoice is the primary", () => {
    const out = render({ attention: [], approvals: [] });
    assert.ok(out.includes("All clear today"));
    assert.ok(out.includes("Nothing waiting on you"));
    assert.equal(count(out, ">Review<"), 0);
    assert.equal(solidPrimaries(out), 1);
  });

  test("approvals cleared: the rail shows Empty", () => {
    const approvals = SAMPLE.SAMPLE_BILLING_OPS_APPROVALS.map((approval) => ({ ...approval, status: "approved" }));
    const out = render({ approvals });
    assert.ok(out.includes("Nothing waiting on you"));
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
});
