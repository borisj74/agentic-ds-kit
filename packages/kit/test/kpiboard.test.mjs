/**
 * KpiBoard: the range drives cards, chart and table; the Scorecards pick the charted metric and
 * say which one is picked; callbacks reach the block's props. Runs against the built kit (dist):
 * build first (npm run build -w agentic-ds-kit). CSS imports are stubbed so the block renders
 * on the server with react-dom/server.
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

const ranges = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

const metrics = [
  {
    id: "revenue",
    label: "Revenue",
    values: { "7d": { value: "$12.1k", delta: "+4%", trend: "up" }, "30d": { value: "$48.2k", delta: "+12%", trend: "up" } },
    columns: [
      { key: "name", header: "Customer" },
      { key: "amount", header: "Revenue", type: "number" },
    ],
    rowsTitle: "Top customers",
    rankBy: "amount",
  },
  {
    id: "signups",
    label: "Signups",
    values: { "7d": { value: "310" }, "30d": { value: "1,284" } },
    columns: [
      { key: "name", header: "Source" },
      { key: "count", header: "Signups", type: "number" },
    ],
    rowsTitle: "Top sources",
  },
  { id: "churn", label: "Churn", values: { "30d": { value: "1.2%", delta: "-0.3%", trend: "down" } }, columns: [{ key: "name", header: "Plan" }] },
];

const series = {
  revenue: { "7d": [{ label: "Mon", value: 1 }], "30d": [{ label: "W1", value: 10 }, { label: "W2", value: 12 }] },
  signups: { "30d": [{ label: "W1", value: 300 }] },
};

const rows = {
  revenue: {
    "30d": [
      { id: "a", name: "Northwind", amount: "$4,100" },
      { id: "b", name: "Globex", amount: "$9,800" },
      { id: "c", name: "Initech", amount: "$2,050" },
    ],
    "7d": [{ id: "d", name: "Umbrella", amount: "$900" }],
  },
  signups: { "30d": [{ id: "s1", name: "Search", count: 640 }] },
};

let logic;
let React;
let renderToStaticMarkup;
let KpiBoard;
let Scoreboard;
let SegmentedControl;
let LineChart;

before(async () => {
  logic = await import("../dist/ui/KpiBoard/kpiBoard.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ KpiBoard } = await import("../dist/ui/KpiBoard/KpiBoard.js"));
  ({ Scoreboard } = await import("../dist/ui/Scoreboard/Scoreboard.js"));
  ({ SegmentedControl } = await import("../dist/ui/SegmentedControl/SegmentedControl.js"));
  ({ LineChart } = await import("../dist/ui/LineChart/LineChart.js"));
});

const base = { metrics, series, rows, ranges };

function render(props) {
  return renderToStaticMarkup(React.createElement(KpiBoard, { ...base, ...props }));
}

/** Render once and return the block's own element tree, so tests can call its children's handlers. */
function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = KpiBoard({ ...base, ...props });
      return out;
    }),
  );
  return out;
}

function find(node, type) {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, type);
      if (hit) return hit;
    }
    return undefined;
  }
  if (node.type === type) return node;
  return find(node.props?.children, type);
}

describe("KpiBoard logic", () => {
  test("range and metric fall back to the first", () => {
    assert.equal(logic.resolveRange(ranges, "nope").value, "7d");
    assert.equal(logic.resolveRange(ranges, "30d").value, "30d");
    assert.equal(logic.resolveMetric(metrics, undefined).id, "revenue");
    assert.equal(logic.resolveMetric(metrics, "churn").id, "churn");
  });

  test("cards follow the range; only the selected one carries the badge", () => {
    const cards = logic.cardsFor(metrics, ranges[1], "signups");
    assert.deepEqual(cards.map((c) => c.value), ["$48.2k", "1,284", "1.2%"]);
    assert.deepEqual(cards.map((c) => c.selected), [false, true, false]);
    assert.deepEqual(cards.map((c) => c.badge), [undefined, logic.SELECTED_BADGE, undefined]);
    assert.equal(cards[0].hint, "last 30 days");
    // A range with no entry for a metric shows a dash.
    assert.equal(logic.cardsFor(metrics, ranges[0], "revenue")[2].value, "—");
  });

  test("series and top rows are per metric and range", () => {
    assert.equal(logic.seriesFor(series, "revenue", "30d").length, 2);
    assert.deepEqual(logic.seriesFor(series, "churn", "30d"), []);
    assert.deepEqual(logic.topRows(rows, metrics[0], "30d", 2).map((r) => r.id), ["b", "a"]);
    assert.deepEqual(logic.topRows(rows, metrics[1], "30d", 5).map((r) => r.id), ["s1"]);
    assert.deepEqual(logic.topRows(rows, metrics[2], "30d", 5), []);
  });
});

describe("KpiBoard rendered", () => {
  test("a labelled section with a Range radio group", () => {
    const html = render();
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"/);
    assert.match(html, /<h2[^>]*>Key metrics<\/h2>/);
    assert.match(html, /role="radiogroup"[^>]*aria-label="Range"/);
  });

  test("the KPI strip is a radiogroup; the checked card is named with its Charted badge", () => {
    const html = render({ defaultSelectedMetric: "signups" });
    assert.match(html, /role="radiogroup"[^>]*aria-label="Key metrics, pick one to chart"/);
    const cards = html.match(/<button[^>]*aria-labelledby="[^"]*"[^>]*>/g) ?? [];
    const checked = cards.filter((tag) => tag.includes('aria-checked="true"'));
    const unchecked = cards.filter((tag) => tag.includes('aria-checked="false"'));
    assert.equal(checked.length, 1);
    assert.equal(unchecked.length, 2);
    assert.equal((html.match(/aria-pressed=/g) ?? []).length, 0, "no toggle buttons");
    const button = checked[0];
    assert.match(button, /role="radio"/);
    assert.match(button, /tabindex="0"/);
    const ids = button.match(/aria-labelledby="([^"]+)"/)[1].split(" ");
    assert.equal(ids.length, 3, "label, value and badge");
    assert.equal(logic.SELECTED_BADGE, "Charted");
    assert.ok(html.includes("Charted"));
  });

  test("goodWhen and a per-range hint reach the Delta", () => {
    const withJudgement = metrics.map((m) => (m.id === "revenue" ? { ...m, goodWhen: "up", values: { ...m.values, "7d": { ...m.values["7d"], hint: "vs last week" } } } : m));
    const html = render({ metrics: withJudgement });
    assert.ok(html.includes("Better"));
    assert.ok(html.includes("vs last week"));
  });

  test("the range changes the cards, the chart title and the table", () => {
    const week = render();
    const month = render({ range: "30d" });
    assert.ok(week.includes("$12.1k") && !week.includes("$48.2k"));
    assert.ok(month.includes("$48.2k"));
    assert.ok(week.includes("Revenue · 7 days") && month.includes("Revenue · 30 days"));
    assert.ok(week.includes("Top customers · 7 days") && week.includes("Umbrella") && !week.includes("Globex"));
    assert.ok(month.includes("Globex") && !month.includes("Umbrella"));
  });

  test("the selected metric drives chart and table", () => {
    const html = render({ range: "30d", selectedMetric: "signups" });
    assert.ok(html.includes("Signups · 30 days"));
    assert.ok(html.includes("Top sources · 30 days") && html.includes("Search"));
    assert.ok(!html.includes("Northwind"));
  });
});

describe("KpiBoard lead and drivers (opt-in)", () => {
  const lead = metrics.map((m) =>
    m.id === "revenue"
      ? {
          ...m,
          icon: "CreditCard",
          sparklineVariant: "area",
          sparklineTone: "trend",
          rowsSubtitle: "Change in revenue per customer",
          chart: {
            "30d": {
              finding: "Up $5.3k on the prior 30 days",
              why: "Two customers brought half of it.",
              prior: [9, 11],
              annotations: [{ index: 1, label: "Northwind added seats", value: "+$1.5k" }],
              xBands: [{ from: 0, to: 0 }],
            },
          },
          breakdown: {
            "30d": { title: "Revenue by plan", description: "Enterprise brings 44% of revenue", data: [{ label: "Enterprise", value: 21400 }, { label: "Pro", value: 9100 }] },
          },
        }
      : m,
  );

  test("cards: an icon on a tinted tile and, with sparklineVariant, the metric's own series, smooth with an end dot", () => {
    const [revenue, signups] = logic.cardsFor(lead, ranges[1], "revenue", series);
    assert.equal(revenue.icon, "CreditCard");
    assert.equal(revenue.iconAppearance, "tinted");
    assert.deepEqual(revenue.sparkline, [10, 12]);
    assert.equal(revenue.sparklineVariant, "area");
    assert.equal(revenue.sparklineTone, "trend");
    assert.equal(revenue.sparklineCurve, "smooth");
    assert.equal(revenue.sparklineMarker, true);
    assert.equal(revenue.deltaAppearance, "badge");
    // Without the opt-in a card keeps today's look.
    assert.equal(signups.icon, undefined);
    assert.equal(signups.sparkline, undefined);
  });

  test("chartFor, breakdownFor and threeLabels", () => {
    assert.equal(logic.chartFor(lead[0], "30d").why, "Two customers brought half of it.");
    assert.equal(logic.chartFor(lead[0], "7d"), undefined);
    assert.equal(logic.breakdownFor(lead[0], "30d").title, "Revenue by plan");
    assert.equal(logic.breakdownFor({ ...lead[0], breakdown: { "30d": { title: "Empty", data: [] } } }, "30d"), undefined);
    const format = logic.threeLabels(30);
    const shown = Array.from({ length: 30 }, (_, i) => format(`d${i}`, i)).filter(Boolean);
    assert.deepEqual(shown, ["d0", "d15", "d29"]);
  });

  test("the chart leads with the finding and why, against a dashed prior with the gain filled", () => {
    const html = render({ metrics: lead, range: "30d" });
    assert.ok(html.includes("Up $5.3k on the prior 30 days"));
    assert.ok(html.includes("Two customers brought half of it."));
    assert.ok(html.includes("This period") && html.includes("Prior 30 days") && html.includes("Gain on prior"));
  });

  test("the table sits in a Card with its subtitle; the breakdown card sits beside it", () => {
    const html = render({ metrics: lead, range: "30d" });
    assert.ok(html.includes("Change in revenue per customer"));
    assert.ok(html.includes("Revenue by plan") && html.includes("Enterprise brings 44% of revenue"));
    assert.ok(html.includes("layout-split"));
  });

  test("spacedLabels: about five labels plus the ends on a wide axis; short axes keep all", () => {
    const shown = (count) => {
      const format = logic.spacedLabels(count);
      return Array.from({ length: count }, (_, i) => (format ? format(String(i), i) : String(i))).filter(Boolean).map(Number);
    };
    assert.deepEqual(shown(30), [0, 6, 12, 18, 24, 29]);
    assert.deepEqual(shown(13), [0, 3, 6, 9, 12]);
    assert.deepEqual(shown(7), [0, 1, 2, 3, 4, 5, 6]);
    // A spaced label right before the last one is dropped.
    assert.deepEqual(shown(21), [0, 4, 8, 12, 16, 20]);
    assert.deepEqual(shown(22), [0, 4, 8, 12, 16, 21]);
  });

  test("the chart animates, is keyed by metric and range (so switching replays it) and takes the caller's end tag", () => {
    const withTag = lead.map((m) => (m.id === "revenue" ? { ...m, chart: { "30d": { ...m.chart["30d"], endTag: "W2 · $12" } } } : m));
    const chart = find(tree({ metrics: withTag, range: "30d" }), LineChart);
    assert.equal(chart.props.animate, true);
    assert.equal(chart.key, "revenue:30d");
    assert.equal(chart.props.series[0].endTag, "W2 · $12");
    const other = find(tree({ metrics: withTag, range: "7d", selectedMetric: "signups" }), LineChart);
    assert.equal(other.key, "signups:7d");
  });

  test("without a breakdown the table takes the full width; without a prior the chart stays an area", () => {
    const html = render({ range: "30d" });
    assert.ok(!html.includes("layout-split"));
    assert.ok(!html.includes("Gain on prior"));
  });
});

describe("KpiBoard callbacks", () => {
  test("picking a card and a range reach the props", () => {
    const calls = [];
    const node = tree({ onSelectedMetricChange: (id) => calls.push(["metric", id]), onRangeChange: (r) => calls.push(["range", r]) });
    const strip = find(node, Scoreboard).props;
    assert.equal(strip.selectable, true);
    assert.equal(strip.value, "revenue");
    strip.onValueChange("churn");
    find(node, SegmentedControl).props.onChange("30d");
    assert.deepEqual(calls, [
      ["metric", "churn"],
      ["range", "30d"],
    ]);
  });
});

describe("KpiBoard in the catalog (MCP)", () => {
  test("list_components returns it as an Analytics block", async () => {
    const { getComponent, listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "kpiboard");
    assert.equal(row?.name, "KpiBoard");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Analytics");
    assert.equal(getComponent("KpiBoard").component.import, 'import { KpiBoard } from "agentic-ds-kit";');
  });
});
