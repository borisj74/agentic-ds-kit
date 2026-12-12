/**
 * FailureClusters: failed runs grouped by likely cause. Logic (sorting, filters, trend words),
 * SSR render through the CSS stub, the listbox, the selected cluster, one solid primary and the
 * catalog. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

const sample = { name: "stripe.refunds.create", error: "429 Too Many Requests" };
const runs = [{ id: "r1", label: "run_1", href: "#r1", agent: "Billing agent", when: "21:48", step: "stripe.refunds.create" }];
const clusters = [
  { id: "small", title: "SMTP 550", status: "known", count: 6, agents: [{ name: "Email agent" }], trend: [1, 1], firstSeen: "Sep 2", lastSeen: "2 h ago", sample, runs: [] },
  { id: "big", title: "Stripe 429 rate limit", status: "new", count: 42, agents: [{ name: "Billing agent" }, { name: "Support agent" }], trend: [2, 6, 18], firstSeen: "06:12", lastSeen: "4 min ago", sample, runs },
  { id: "back", title: "Sheets token expired", status: "regressed", count: 19, agents: [{ name: "Data sync agent" }], trend: [0, 9], firstSeen: "Last week", lastSeen: "9 min ago", sample, runs: [] },
];

let logic;
let React;
let renderToStaticMarkup;
let FailureClusters;
let Button;
let LineChart;
let KitLabelsProvider;

before(async () => {
  logic = await import("../dist/ui/FailureClusters/failureClusters.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ FailureClusters } = await import("../dist/ui/FailureClusters/FailureClusters.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
  ({ LineChart } = await import("../dist/ui/LineChart/LineChart.js"));
  ({ KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

function render(props) {
  return renderToStaticMarkup(React.createElement(FailureClusters, { clusters, ...props }));
}

function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = FailureClusters({ clusters, ...props });
      return out;
    }),
  );
  return out;
}

function findAll(node, type, hits = []) {
  if (!node || typeof node !== "object") return hits;
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, type, hits);
    return hits;
  }
  if (node.type === type) hits.push(node);
  if (typeof node.type === "function" && node.props?.cluster) findAll(node.type(node.props), type, hits);
  findAll(node.props?.children, type, hits);
  // Slot props hold elements too (the footer's start and end).
  findAll(node.props?.start, type, hits);
  findAll(node.props?.end, type, hits);
  return hits;
}

const solidPrimaries = (html) => (html.match(/_solid_\w+ _primary_/g) ?? []).length;
const handlers = { onMarkKnown() {}, onMute() {}, onOpenIssue() {} };

describe("FailureClusters logic", () => {
  test("triage order; filters by status and agent", () => {
    assert.deepEqual(logic.sortClusters(clusters).map((c) => c.id), ["big", "back", "small"]);
    assert.deepEqual(logic.filterClusters(clusters).map((c) => c.id), ["back", "big", "small"], "Regressed, then New, then Known");
    assert.deepEqual(logic.filterClusters(clusters, { status: "regressed" }).map((c) => c.id), ["back"]);
    assert.deepEqual(logic.filterClusters(clusters, { agent: "Support agent" }).map((c) => c.id), ["big"]);
  });

  test("groups: Needs a look, Known, Fixed, with run totals; empty groups left out", () => {
    const more = [...clusters, { ...clusters[1], id: "big2", count: 50 }, { ...clusters[0], id: "done", status: "fixed", count: 3 }];
    const groups = logic.groupClusters(more);
    assert.deepEqual(groups.map((g) => g.group), ["attention", "known", "fixed"]);
    assert.deepEqual(groups[0].clusters.map((c) => c.id), ["back", "big2", "big"], "Regressed first, then New largest first");
    assert.deepEqual(groups.map((g) => g.total), [111, 6, 3]);
    assert.deepEqual(logic.groupClusters(clusters).map((g) => g.group), ["attention", "known"]);
  });

  test("error first line and chart reading", () => {
    assert.equal(logic.errorLine(["401 Unauthorized", "invalid_grant"]), "401 Unauthorized");
    assert.equal(logic.errorLine("TimeoutError\nat fetch"), "TimeoutError");
    assert.deepEqual(logic.chartRead([0, 0, 1, 2, 4, 6, 11, 18]), { last: 18, average: 5, ratio: 18 / 5.25 });
    assert.deepEqual(logic.chartRead([]), { last: 0, average: 0, ratio: 0 });
  });

  test("trend in words", () => {
    assert.deepEqual(logic.trendWords([2, 6, 18]), { direction: "up", text: "12 more than the previous period" });
    assert.deepEqual(logic.trendWords([0, 9]), { direction: "new", text: "New this period" });
    assert.deepEqual(logic.trendWords([10, 6]), { direction: "down", text: "4 fewer than the previous period" });
    assert.deepEqual(logic.trendWords([10, 10]), { direction: "flat", text: "Same as the previous period" });
    assert.deepEqual(logic.trendWords([1, 0]), { direction: "down", text: "None this period" });
  });
});

describe("FailureClusters render", () => {
  test("a labelled section with a grouped listbox in triage order, statuses and trends in words", () => {
    const html = render({ ...handlers, filters: { time: "Last 24 hours" } });
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"[^>]*>.*<h2[^>]*>Failures<\/h2>/s);
    assert.ok(html.includes("67 failed runs in 3 causes · 2 need a look · last 24 hours"));
    assert.match(html, /role="listbox"/);
    assert.match(html, /role="group" aria-label="Needs a look, 61 failed runs"/);
    assert.match(html, /role="group" aria-label="Known, 6 failed runs"/);
    assert.match(html, /role="option" aria-selected="true" tabindex="0"/);
    for (const text of ["New", "Regressed", "Known", "12 more than the previous period", "Back this period", "42 failed runs", "Filter failures", "429 Too Many Requests"]) {
      assert.ok(html.includes(text), text);
    }
    const order = ["Sheets token expired", "Stripe 429 rate limit", "SMTP 550"].map((t) => html.indexOf(t));
    assert.deepEqual([...order].sort((x, y) => x - y), order, "Regressed, then New, then Known");
  });

  test("the selected cluster reads like a ticket: facts, sample call, chart, actions, then the runs Card", () => {
    const html = render(handlers);
    for (const text of ["First seen", "06:12", "Last seen", "4 min ago", "Failed runs", "Agents", "Failures over time", "Sample failing call", "stripe.refunds.create", "Recent runs", "1 most recent failed run for Stripe 429 rate limit", "run_1", "Open issue", "Mark known", "Mute 24h"]) {
      assert.ok(html.includes(text), text);
    }
    assert.match(html, /<dl[^>]*>.*<dt[^>]*>Failed runs<\/dt>/s, "facts are a dl");
    assert.equal(solidPrimaries(html), 0, "Open issue is outline neutral: the page keeps its own one primary");
    assert.ok(html.includes("Billing agent, Support agent"), "agents are named as text");
    assert.ok(html.indexOf("Sample failing call") < html.indexOf("Failures over time"), "the failing call comes before the chart");
    assert.ok(html.indexOf("Failures over time") < html.indexOf("Open issue"), "actions follow the evidence");
    const detailEnd = html.indexOf("</section>", html.indexOf("Open issue"));
    assert.ok(detailEnd < html.indexOf("Recent runs"), "Recent runs sit outside the detail, under both columns");
    assert.ok(!/<caption/.test(html), "no repeated caption under the runs table");
  });

  test("fixedAt, issue and previousTrend show when given", () => {
    const withData = [
      { ...clusters[2], fixedAt: "Thu" },
      { ...clusters[0], issue: { key: "OPS-198", href: "#OPS-198" } },
      { ...clusters[1], previousTrend: [3, 4, 5], trendLabels: ["15:00", "18:00", "21:00"] },
    ];
    const html = render({ clusters: withData, filters: { time: "Last 24 hours" } });
    assert.ok(html.includes("Fixed Thu, back this period"));
    assert.ok(html.includes("Same as the previous period · OPS-198"));
    assert.ok(html.includes("Previous 24 hours"), "dashed comparison series is labelled from the time filter");
    assert.ok(html.includes("18 since 21:00, over 2 times the average"));
    const node = tree({ clusters: withData });
    const chart = findAll(node, LineChart)[0];
    assert.equal(chart.props.series[1].dashed, true);
    assert.equal(chart.props.highlightLast, true);
    assert.deepEqual(chart.props.referenceLine, { value: 9, label: "Average 9", highlight: "above" });
  });

  test("built-in words come from KitLabelsProvider", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        KitLabelsProvider,
        { labels: { failureGroup: (g) => (g === "attention" ? "À regarder" : "Connu"), failureRecentRuns: "Exécutions récentes" } },
        React.createElement(FailureClusters, { clusters }),
      ),
    );
    assert.ok(html.includes("À regarder"));
    assert.ok(html.includes("Exécutions récentes"));
  });

  test("filtered to nothing shows Empty", () => {
    assert.ok(render({ filters: { agent: "Nobody" } }).includes("No failures in this window"));
  });
});

describe("FailureClusters callbacks", () => {
  test("actions reach the props for the selected cluster", () => {
    const calls = [];
    const node = tree({ selectedId: "back", onMarkKnown: (id) => calls.push(["known", id]), onMute: (id) => calls.push(["mute", id]), onOpenIssue: (id) => calls.push(["issue", id]) });
    const buttons = findAll(node, Button);
    buttons.find((b) => b.props.children === "Mark known").props.onClick();
    buttons.find((b) => b.props.children === "Mute 24h").props.onClick();
    buttons.find((b) => b.props.children === "Open issue").props.onClick();
    assert.deepEqual(calls, [["known", "back"], ["mute", "back"], ["issue", "back"]]);
  });
});

describe("FailureClusters in the catalog (MCP)", () => {
  test("list_components returns it as an Agents block", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "failureclusters");
    assert.equal(row?.name, "FailureClusters");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Agents");
  });
});
