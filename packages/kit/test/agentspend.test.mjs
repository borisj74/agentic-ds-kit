/**
 * AgentSpend block: logic (money, per-day, split views, pins, axis labels) and the SSR render of
 * the parts that read without a measured width. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit).
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { before, describe, test } from "node:test";
import { readFileSync } from "node:fs";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let logic;
let React;
let renderToStaticMarkup;
let AgentSpend;

before(async () => {
  logic = await import("../dist/ui/AgentSpend/agentSpend.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentSpend } = await import("../dist/ui/AgentSpend/AgentSpend.js"));
});

const DAYS = Array.from({ length: 31 }, (_, index) => `${index + 1} Dec`);
const PER_DAY = [100, 120, 130, 380, 140, 150, 260, 160, 180];
const RUNNING = PER_DAY.map((_, i) => PER_DAY.slice(0, i + 1).reduce((a, b) => a + b, 0));
const FORECAST = DAYS.map((_, i) => (i < 8 ? undefined : Math.round(1620 + ((5180 - 1620) * (i - 8)) / 22)));
const SPIKES = [
  { id: "a", day: "4 Dec", agent: "Collections agent", amount: 248, usual: 45, cause: "Retried webhooks", status: "open" },
  { id: "b", day: "7 Dec", agent: "Invoice drafter", amount: 150, usual: 36, cause: "VAT change", status: "expected" },
  { id: "c", day: "2 Dec", agent: "Tax checker", amount: 64, usual: 28, cause: "Quarterly returns", status: "checked" },
];

function render(props = {}) {
  return renderToStaticMarkup(
    React.createElement(AgentSpend, {
      period: { name: "December", labels: DAYS, today: 8, ranges: [{ value: "month", label: "This month" }, { value: "last", label: "Last month" }] },
      budget: { amount: 4000 },
      spent: { amount: 1620, previousAverage: 130, compareLabel: "vs same days in Nov" },
      forecast: { amount: 5180, data: FORECAST, overOn: 23 },
      daily: RUNNING,
      split: { agent: [{ id: "c", label: "Collections agent", value: 612, previous: 434 }, { id: "i", label: "Invoice drafter", value: 438 }], model: [{ id: "l", label: "Large", value: 1050 }] },
      spikes: SPIKES,
      onAdjustBudget: () => {},
      onReviewSpike: () => {},
      ...props,
    }),
  );
}

describe("AgentSpend logic", () => {
  test("money: whole units in the currency; unknown codes fall back to plain numbers", () => {
    assert.equal(logic.moneyFormatter("USD")(4000), "$4,000");
    assert.equal(logic.moneyFormatter("USD")(107.6), "$108");
    assert.equal(logic.moneyFormatter("EUR")(1180), "€1,180");
    assert.equal(logic.moneyFormatter("NOPE!")(1180), "1,180");
  });

  test("perDay and percentOf", () => {
    assert.deepEqual(logic.perDay(RUNNING), PER_DAY);
    assert.equal(logic.percentOf(1620, 4000), 41);
    assert.equal(logic.percentOf(5, 0), 0);
  });

  test("splitViews keeps switcher order and drops empty views", () => {
    assert.deepEqual(logic.splitViews({ model: [{ id: "x", label: "X", value: 1 }], agent: [{ id: "y", label: "Y", value: 1 }], project: [] }), ["agent", "model"]);
    assert.deepEqual(logic.splitViews(undefined), []);
  });

  test("pinnedSpikes: open and expected in the period, with what they cost over usual", () => {
    const pins = logic.pinnedSpikes(SPIKES, DAYS);
    assert.deepEqual(pins.map((p) => [p.spike.id, p.index, p.extra]), [["a", 3, 203], ["b", 6, 114]]);
    assert.deepEqual(logic.pinnedSpikes([{ ...SPIKES[0], day: "4 Nov" }], DAYS), []);
  });

  test("axisIndexes: first, today, middle, over day and last; compact drops the middle", () => {
    assert.deepEqual([...logic.axisIndexes(31, 8, 23, false)].sort((a, b) => a - b), [0, 8, 14, 23, 30]);
    assert.deepEqual([...logic.axisIndexes(31, 8, 23, true)].sort((a, b) => a - b), [0, 8, 23, 30]);
    assert.deepEqual([...logic.axisIndexes(31, 1, undefined, false)].sort((a, b) => a - b), [1, 14, 30]);
  });
});

describe("AgentSpend render", () => {
  test("over budget: section named by its h2, the Alert with Adjust budget and Open spike, words for every judgement", () => {
    const html = render();
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+)"[\s\S]*<h2 id="\1"[^>]*>Agent spend<\/h2>/);
    for (const text of [
      "December passes its $4,000 budget on 24 Dec at this pace",
      "Adjust budget",
      "Open 4 Dec spike",
      "Over budget",
      "Worse",
      "+$1,180",
      "$1,180 over",
      "Two spikes, 4 Dec and 7 Dec, cost $317 more than those agents&#x27; usual days.",
      "About $108 a day keeps December inside · 22 days left",
      "Not explained",
      "Expected",
      "Checked",
      "usual $45",
    ]) {
      assert.ok(html.includes(text), text);
    }
  });

  test("under budget: no Alert, no Over budget, headline says under", () => {
    const html = render({ forecast: { amount: 3600, data: FORECAST } });
    assert.ok(!html.includes("Adjust budget"));
    assert.ok(!html.includes("Over budget"));
    assert.ok(html.includes("$400 under"));
  });

  test("one solid primary at most: Adjust budget; no Open spike without an open spike", () => {
    const html = render({ spikes: SPIKES.filter((s) => s.status !== "open") });
    assert.ok(html.includes("Adjust budget"));
    assert.ok(!html.includes("Open 4 Dec spike"));
  });

  test("Mark expected shows on open spikes only when onMarkExpected is passed", () => {
    assert.ok(!render().includes("Mark expected"));
    const html = render({ onMarkExpected: () => {} });
    assert.equal(html.split("Mark expected").length - 1, 1);
  });

  test("split switcher only with two or more views; copy props override defaults", () => {
    const html = render({ splitSubtitle: "Custom split", chartHeadline: "Custom headline", spikesFooter: "Foot line" });
    assert.match(html, /aria-label="Split by"/);
    assert.ok(html.includes("Custom split") && html.includes("Custom headline") && html.includes("Foot line"));
    const single = render({ split: { agent: [{ id: "c", label: "Collections agent", value: 612 }] } });
    assert.ok(!/aria-label="Split by"/.test(single));
  });

  test("contract lists every prop the block takes, and the index entry is a block", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/agentspend.json", import.meta.url), "utf8"));
    const index = JSON.parse(readFileSync(new URL("../contracts/index.json", import.meta.url), "utf8"));
    for (const prop of ["period", "currency", "budget", "spent", "forecast", "daily", "split", "spikes", "onAdjustBudget", "onReviewSpike", "onMarkExpected", "onSplitChange", "onRangeChange"]) {
      assert.ok(prop in contract.props, prop);
    }
    const entry = index.find((e) => e.id === "agentspend");
    assert.equal(entry.kind, "block");
    assert.equal(entry.level, "block");
  });

  test("list_components returns it as a block; get_component finds it (the 30 KB budget is in mcp.test.mjs)", async () => {
    const { listComponents, getComponent } = await import("../bin/catalog.mjs");
    const list = listComponents();
    const row = list.components.find((item) => item.id === "agentspend");
    assert.equal(row?.name, "AgentSpend");
    assert.equal(row.kind, "block");
    assert.equal(getComponent("AgentSpend").component.id, "agentspend");
    const entry = readFileSync(new URL("../src/index.ts", import.meta.url), "utf8");
    assert.ok(entry.includes('export * from "../ui/AgentSpend";'));
  });

  test("no raw hex in the block's CSS", () => {
    const css = readFileSync(new URL("../ui/AgentSpend/AgentSpend.module.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  });

  test("the Over budget Badge is not dropped on compact cards (Scorecard wraps it)", () => {
    const src = readFileSync(new URL("../ui/AgentSpend/AgentSpend.tsx", import.meta.url), "utf8");
    assert.match(src, /badge: isOver \? "Over budget" : undefined/);
    assert.doesNotMatch(src, /isOver && !compact/);
  });
});
