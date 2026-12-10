/**
 * RunningNow idleText: an idle strip with no count and no icon, only the line.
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
let RunningNow;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ RunningNow } = await import("../dist/ui/RunningNow/RunningNow.js"));
});

const html = (props) => renderToStaticMarkup(React.createElement(RunningNow, props));

describe("RunningNow idleText", () => {
  test("idle: the label has no count and the line has no icon", () => {
    const out = html({ items: [], idleText: "Idle · last run 2h ago" });
    assert.match(out, /<h3[^>]*>Running now<\/h3>/, "label without a count");
    assert.match(out, />Idle · last run 2h ago</);
    assert.doesNotMatch(out, /lucide-clock/, "no clock icon");
    assert.doesNotMatch(out, /Nothing running right now/, "idleText takes the place of emptyText");
  });

  test("without idleText the empty strip keeps the count 0 and the clock", () => {
    const out = html({ items: [] });
    assert.match(out, /_count_[^>]*>0</);
    assert.match(out, /lucide-clock/);
    assert.match(out, />Nothing running right now</);
  });

  test("idleText is ignored while items run or while loading", () => {
    const running = html({ items: [{ id: "a", name: "Docs sweep", status: "running" }], idleText: "Idle · last run 2h ago" });
    assert.doesNotMatch(running, /Idle · last run/);
    assert.match(running, /_count_[^>]*>1</);
    const loading = html({ items: [], loading: true, idleText: "Idle · last run 2h ago" });
    assert.doesNotMatch(loading, /Idle · last run/);
  });
});

describe("RunningNow status word", () => {
  test("waiting and failed say their word in a kit Badge, with no activity line when there is none", () => {
    for (const [status, word, tone] of [["waiting", "Needs you", "warning"], ["failed", "Failed", "danger"]]) {
      const out = html({ layout: "stack", items: [{ id: "m", name: "Migrate DB", status, elapsed: "00:31" }] });
      assert.match(out, new RegExp(`<span class="_badge_[^"]*_soft_[^"]*_${tone}_[^"]*_sm_[^"]*">${word}</span>`), `${status}: Badge sm soft ${tone}`);
      assert.doesNotMatch(out, /_activity_/, `${status}: no empty activity`);
    }
  });

  test("the name, word and activity are read apart", () => {
    const out = html({ items: [{ id: "m", name: "Migrate DB", status: "waiting", activity: "waiting for OK" }] });
    assert.match(out, /Migrate DB<\/span><span class="_srOnly_[^"]*">, <\/span>/);
    assert.match(out, /_srOnly_[^"]*">, <\/span><span class="_activity_[^"]*">waiting for OK</);
  });

  test("running keeps its word and activity for screen readers only", () => {
    const out = html({ items: [{ id: "r", name: "Docs sweep", status: "running", activity: "reading 14 pages" }] });
    assert.doesNotMatch(out, />Needs you<|>Failed</);
    assert.match(out, /_srOnly_[^>]*>, reading 14 pages</);
    assert.match(out, /_srOnly_[^>]*>, Running</);
    assert.doesNotMatch(out, /class="_activity_/, "no visible activity in the quiet line");
  });
});

describe("RunningNow tiers", () => {
  const items = [
    { id: "a", name: "Alpha", status: "running" },
    { id: "b", name: "Bravo", status: "failed" },
    { id: "c", name: "Charlie", status: "waiting" },
    { id: "d", name: "Delta", status: "running" },
    { id: "e", name: "Echo", status: "waiting" },
    { id: "f", name: "Foxtrot", status: "failed" },
  ];
  const order = (out) => [...out.matchAll(/>(Alpha|Bravo|Charlie|Delta|Echo|Foxtrot)</g)].map((m) => m[1]);

  test("sorts waiting, then failed, then running, keeping the caller's order inside each group", () => {
    assert.deepEqual(order(html({ items, maxVisible: 6 })), ["Charlie", "Echo", "Bravo", "Foxtrot", "Alpha", "Delta"]);
  });

  test("exceptions take the visible places first; only the rest folds into N more", () => {
    const out = html({ items, maxVisible: 4 });
    assert.deepEqual(order(out), ["Charlie", "Echo", "Bravo", "Foxtrot"]);
    assert.match(out, />2 more running</);
  });

  test("running agents share one quiet line with one spinner", () => {
    const out = html({ items: [items[0], items[3], items[1]], maxVisible: 3 });
    assert.equal(out.match(/lucide-loader-circle/g)?.length, 1);
    assert.match(out, /class="_quietList_[^"]*"><li[^>]*>.*Alpha.*Delta/);
  });

  test("onStop: Stop beside a waiting chip and after each running clock, none on failed", () => {
    const out = html({ items: [items[0], items[1], items[2]], maxVisible: 3, onStop: () => {} });
    assert.match(out, /aria-label="Stop Charlie"/);
    assert.match(out, /aria-label="Stop Alpha"/);
    assert.doesNotMatch(out, /aria-label="Stop Bravo"/);
  });

  test("View all sits on the label line whenever onShowAll is set", () => {
    const out = html({ items: [items[0]], onShowAll: () => {} });
    assert.match(out, /aria-label="View all running"[^>]*>View all</);
  });
});
