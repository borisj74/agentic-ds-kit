/**
 * ChangeSummary: summary sentence, groupBy "sentiment", per-row why, onAsk and the quiet-month state.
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

const items = [
  { id: "mrr", label: "MRR", before: "$372.1k", after: "$412.6k", delta: "+10.9%", direction: "up", sentiment: "good", why: "Upgrades from Growth to Scale" },
  { id: "starter", label: "Starter churn", before: "2.4%", after: "4.8%", delta: "+2.4 pt", direction: "up", sentiment: "bad" },
  { id: "trial", label: "Trial conversion", before: "22%", after: "22%", delta: "0 pt", direction: "flat" },
  { id: "churn", label: "Churn rate", before: "2.6%", after: "2.1%", delta: "−0.5 pt", direction: "down", sentiment: "good" },
];

let React;
let renderToStaticMarkup;
let ChangeSummary;
let groupBySentiment;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ChangeSummary } = await import("../dist/ui/ChangeSummary/ChangeSummary.js"));
  ({ groupBySentiment } = await import("../dist/ui/ChangeSummary/changeSummary.logic.js"));
});

const render = (props) => renderToStaticMarkup(React.createElement(ChangeSummary, { items, ...props }));

describe("ChangeSummary", () => {
  test("groupBySentiment: Better, Worse, Steady in order, item order kept, missing sentiment is neutral, empty groups dropped", () => {
    const groups = groupBySentiment(items);
    assert.deepEqual(groups.map((g) => g.label), ["Better", "Worse", "Steady"]);
    assert.deepEqual(groups[0].items.map((i) => i.id), ["mrr", "churn"]);
    assert.deepEqual(groupBySentiment(items.slice(0, 1)).map((g) => g.label), ["Better"]);
  });

  test("flat list by default; groupBy sentiment renders an h4 per group with its count", () => {
    assert.ok(!render().includes("<h4"));
    const html = render({ groupBy: "sentiment" });
    assert.equal((html.match(/<h4/g) ?? []).length, 3);
    assert.match(html, /Better<span[^>]*>2<\/span>/);
  });

  test("why shows under the values and joins the spoken sentence", () => {
    const html = render();
    assert.match(html, /MRR up \+10\.9%, good\. \$372\.1k to \$412\.6k\. Upgrades from Growth to Scale\./);
    assert.match(html, /Starter churn up \+2\.4 pt, bad\. 2\.4% to 4\.8%\.</);
  });

  test("summary leads; onViewAll and onAsk render kit Buttons", () => {
    const html = render({ summary: "A strong month.", onViewAll() {}, onAsk() {} });
    assert.ok(html.indexOf("A strong month.") < html.indexOf("MRR"));
    assert.match(html, /View full report/);
    assert.match(html, /Ask in Chat/);
    assert.equal((html.match(/<button/g) ?? []).length, 2);
  });

  test("quiet month: summary with no items shows the summary, not Empty; no items and no summary shows Empty", () => {
    const quiet = render({ items: [], summary: "No metric moved more than 2%.", period: "Oct → Nov", onAsk() {} });
    assert.match(quiet, /No metric moved more than 2%\./);
    assert.ok(!quiet.includes("Nothing to compare yet"));
    assert.match(quiet, /Oct → Nov/);
    assert.match(quiet, /Ask in Chat/);
    assert.match(render({ items: [] }), /Nothing to compare yet/);
  });

  test("loading is aria-busy and hides summary and actions", () => {
    const html = render({ loading: true, summary: "A strong month.", onAsk() {} });
    assert.match(html, /aria-busy="true"/);
    assert.ok(!html.includes("A strong month."));
    assert.ok(!html.includes("Ask in Chat"));
  });
});


describe("ChangeSummary row delta", () => {
  test("each change is a kit Delta level with the label, toned by sentiment, never by direction", () => {
    const html = render();
    // Delta sits on the label line, inside the aria-hidden visual row.
    assert.match(html, /_labelLine_[^"]*"><span class="_label_[^"]*">MRR<\/span><span[^>]*_delta_[^>]*>/);
    // Up and good is success; up and bad is danger; down and good stays success; no sentiment is neutral.
    const toneOf = (value) => {
      const at = html.indexOf(`>${value}</span>`);
      const open = html.lastIndexOf('<span class="_delta_', at);
      return html.slice(open, html.indexOf(">", open));
    };
    assert.match(toneOf("+10.9%"), /_success_/);
    assert.match(toneOf("+2.4 pt"), /_danger_/);
    assert.match(toneOf("−0.5 pt"), /_success_/);
    assert.match(toneOf("0 pt"), /_neutral_/);
  });

  test("no header icon; the spoken sentence is unchanged", () => {
    const html = render({ summary: "A strong month." });
    assert.ok(!html.includes("lucide-trending-up"));
    assert.match(html, /MRR up \+10\.9%, good\. \$372\.1k to \$412\.6k\. Upgrades from Growth to Scale\./);
  });
});

describe("ChangeSummary layout=strip", () => {
  test("figures with no on-screen sentiment words; spoken line keeps them", () => {
    const html = render({ layout: "strip", title: "What the plan changes", period: "Expected after the run", onViewAll() {} });
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+)"[^>]*>.*<h3 id="\1"[^>]*>What the plan changes<\/h3>/s);
    assert.ok(html.includes("Expected after the run"));
    assert.ok(!html.includes("· good"));
    assert.ok(!html.includes("· bad"));
    assert.ok(html.includes("MRR up +10.9%, good."));
    assert.equal((html.match(/<li/g) ?? []).length, items.length);
    assert.ok(!html.includes("View full report"));
  });

  test("an after-only item is one figure: no arrow, no Delta; a full item still shows before → after and its Delta", () => {
    const estimate = { id: "est", label: "Run, estimated", after: "~4 min · ~$0.80" };
    const html = render({ layout: "strip", items: [items[0], estimate] });
    const [full, figure] = html.split("<li").slice(1);
    // Full item unchanged: before, the arrow icon, after and the Delta value.
    assert.ok(full.includes("$372.1k") && full.includes("$412.6k") && full.includes("lucide-arrow-right") && full.includes("+10.9%"));
    // After-only: the figure alone, spoken as label and value.
    assert.ok(figure.includes("~4 min · ~$0.80"));
    assert.ok(figure.includes(">Run, estimated ~4 min · ~$0.80.<"));
    assert.ok(!figure.includes("lucide-arrow-right"));
    assert.ok(!figure.includes("undefined"));
    for (const layout of ["list", "compact"]) {
      const other = render({ layout, items: [estimate] });
      assert.ok(other.includes("~4 min · ~$0.80") && !other.includes("undefined") && !other.includes("from "), layout);
    }
  });

  test("the default list keeps its sentiment words", () => {
    assert.ok(render({}).includes("· good"));
  });
});

describe('ChangeSummary layout="compact"', () => {
  test("framed figures: after value, Delta, · worse only when bad, from {before}; spoken line keeps the words", () => {
    const html = render({ layout: "compact", title: "What this change does", period: "main → agent/rate-limit", summary: "Ignored here", onViewAll() {}, groupBy: "sentiment" });
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+)"[^>]*>.*<h3 id="\1"[^>]*>What this change does<\/h3>/s);
    assert.ok(html.includes("main → agent/rate-limit"));
    assert.equal((html.match(/<li/g) ?? []).length, items.length);
    assert.equal((html.match(/· worse/g) ?? []).length, 1);
    assert.ok(html.includes("from $372.1k"));
    assert.ok(html.includes("MRR up +10.9%, good."));
    assert.ok(!html.includes("Ignored here"));
    assert.ok(!html.includes("View full report"));
    assert.ok(!html.includes("<h4"));
  });

  test("loading is aria-busy; no items shows the empty line", () => {
    assert.match(render({ layout: "compact", loading: true }), /aria-busy="true"/);
    assert.match(render({ layout: "compact", items: [] }), /Changes show after two full periods of data\./);
  });
});
