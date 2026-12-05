/**
 * AnomalyDetail: header with status and severity in words, What happened chart and impact,
 * likely cause with confidence in words, evidence, ruled-out causes, Review fix outline neutral, Not the cause ghost neutral, and the
 * labels. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

const chart = {
  labels: ["21:00", "23:00", "01:00"],
  series: [
    { label: "Received", data: [2100, 736, 702] },
    { label: "Sent", data: [2100, 2140, 2050], dashed: true },
  ],
  description: "Events per two hours",
};

const impact = [
  { id: "a", label: "Events not billed", value: "9,412" },
  { id: "b", label: "Revenue at stake", value: "€21,600" },
  { id: "c", label: "Accounts", value: "38 of 412" },
  { id: "d", label: "Region", value: "EU-West only" },
  { id: "e", label: "Fifth figure", value: "cut" },
];

const cause = {
  title: "The collector still signs with the old key",
  description: "Billing rejects the events.",
  confidence: "high",
  confidenceNote: "91%",
  source: "5 sources",
};

const agentActor = { id: "w", name: "Usage watcher", kind: "agent" };
const evidence = [{ id: "e1", type: "run", actor: agentActor, verb: "flagged", object: "the drop", at: "2026-12-01T06:40:00Z" }];

const alternatives = [
  { id: "x", label: "Customers used less", detail: "App counts are up", verdict: "ruled-out" },
  { id: "y", label: "Clock skew", verdict: "unverified" },
];

let React;
let renderToStaticMarkup;
let AnomalyDetail;
let KitLabelsProvider;
let InsightCard;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AnomalyDetail } = await import("../dist/ui/AnomalyDetail/AnomalyDetail.js"));
  ({ KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
  ({ InsightCard } = await import("../dist/ui/InsightCard/InsightCard.js"));
});

const base = { title: "EU-West usage stopped reaching billing", chart, onReviewFix() {}, onRejectCause() {} };
const render = (props = {}) => renderToStaticMarkup(React.createElement(AnomalyDetail, { ...base, ...props }));
const solidPrimaries = (html) => (html.match(/_solid_\w+ _primary_/g) ?? []).length;

describe("AnomalyDetail render", () => {
  test("a labelled section with the title, status and severity in words", () => {
    const html = render({ severity: "high", lead: "Flagged at 06:40" });
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"[^>]*>.*<h2[^>]*>EU-West usage stopped reaching billing<\/h2>/s);
    for (const text of ["Open", "High severity", "Flagged at 06:40", "What happened", "Events per two hours"]) {
      assert.ok(html.includes(text), text);
    }
  });

  test("impact shows at most four figures", () => {
    const html = render({ impact });
    for (const text of ["9,412", "€21,600", "38 of 412", "EU-West only"]) assert.ok(html.includes(text), text);
    assert.ok(!html.includes("Fifth figure"));
  });

  test("the cause has confidence in words, Review fix outline neutral md, Not the cause ghost neutral md, no solid primary", () => {
    const html = render({ cause, agent: "Usage watcher" });
    for (const text of ["Likely cause · Usage watcher", "The collector still signs with the old key", "High confidence · 91%", "5 sources", "Review fix", "Not the cause"]) {
      assert.ok(html.includes(text), text);
    }
    assert.equal(solidPrimaries(html), 0);
    assert.match(html, /<button[^>]*class="[^"]*_outline_[^"]*_neutral_[^"]*"[^>]*><span>Review fix<\/span>/, "Review fix is outline neutral");
    assert.match(html, /<button[^>]*class="[^"]*_ghost_[^"]*_neutral_[^"]*"[^>]*><span>Not the cause<\/span>/, "Not the cause is ghost neutral");
    assert.match(html, /<button[^>]*class="[^"]*_md_[^"]*"[^>]*><span>Review fix<\/span>/, "Review fix is md, the Card footer size");
    assert.ok(html.indexOf("Not the cause") < html.indexOf("Review fix"), "Review fix is last");
  });

  test("anything but open hides the actions", () => {
    for (const status of ["fixing", "resolved", "dismissed"]) {
      const html = render({ cause, status });
      assert.ok(!html.includes("Review fix"), status);
      assert.ok(!html.includes("Not the cause"), status);
      assert.equal(solidPrimaries(html), 0, status);
    }
    assert.ok(render({ cause, status: "fixing" }).includes("Fixing"));
  });

  test("without a cause it says so and offers no actions", () => {
    const html = render();
    assert.ok(html.includes("No likely cause yet"));
    assert.ok(!html.includes("Review fix"));
  });

  test("evidence and ruled-out causes sit beside, verdicts in words", () => {
    const html = render({ cause, evidence, alternatives });
    for (const text of ["Evidence", "flagged", "Checked and ruled out", "Customers used less", "Ruled out", "Unverified"]) {
      assert.ok(html.includes(text), text);
    }
    assert.match(html, /role="listbox"|role="list"/);
  });

  test("labels come from KitLabelsProvider", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        KitLabelsProvider,
        { labels: { anomalyWhatHappened: "Was passiert ist", anomalyStatus: () => "Offen" } },
        React.createElement(AnomalyDetail, base),
      ),
    );
    assert.ok(html.includes("Was passiert ist"));
    assert.ok(html.includes("Offen"));
  });
});

describe("AnomalyDetail callbacks", () => {
  test("Review fix and Not the cause reach the props", () => {
    const calls = [];
    const find = (n) => {
      if (!n || typeof n !== "object") return null;
      if (Array.isArray(n)) return n.map(find).find(Boolean) ?? null;
      if (n.type === InsightCard) return n;
      return find(n.props?.children);
    };
    let out;
    // Hooks need a renderer: call the block inside a probe component and keep its element tree.
    renderToStaticMarkup(
      React.createElement(function Probe() {
        out = AnomalyDetail({ ...base, cause, onReviewFix: () => calls.push("fix"), onRejectCause: () => calls.push("reject") });
        return out;
      }),
    );
    const card = find(out);
    card.props.primaryAction.onClick();
    card.props.secondaryAction.onClick();
    assert.deepEqual(calls, ["fix", "reject"]);
  });
});

describe("AnomalyDetail in the catalog (MCP)", () => {
  test("list_components returns it as an Agents block", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "anomalydetail");
    assert.equal(row?.name, "AnomalyDetail");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Agents");
  });
});
