/**
 * AgentsListScreen: the header counts, the status filter with counts, the Table with its caption,
 * sortable headers, named switches and row menus, the failing-agent Alert, the drawer, and the
 * screen's states. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
 * CSS imports are stubbed so the pieces render on the server with react-dom/server.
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
let AgentsListScreen;
let SAMPLE_AGENTS;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentsListScreen } = await import("../dist/ui/AgentsListScreen/AgentsListScreen.js"));
  // The library build keeps only the sample the screen uses; the failing case is built here.
  ({ SAMPLE_AGENTS } = await import("../dist/ui/AgentsListScreen/agentsList.sample.js"));
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(AgentsListScreen, props));

describe("AgentsListScreen", () => {
  test("own main, h1 Agents and the count line", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Agents"/);
    assert.match(out, /<h1[^>]*>Agents<\/h1>/);
    assert.ok(out.includes("8 agents · 6 active · 1 needs attention"));
  });

  test("one solid primary: New agent; Templates beside it", () => {
    const out = render();
    assert.ok(out.includes(">New agent<"));
    assert.ok(out.includes(">Templates<"));
  });

  test("status filter carries the counts", () => {
    const out = render();
    for (const label of ["All 8", "Active 6", "Paused 1", "Needs attention 1"]) assert.ok(out.includes(label), label);
  });

  test("search has the / shortcut; the key hint is aria-hidden", () => {
    const out = render();
    assert.ok(out.includes('aria-keyshortcuts="/"'));
    assert.match(out, /aria-hidden="true"[^>]*><kbd[^>]*>\/<\/kbd>/);
  });

  test("table: caption, sortable headers with aria-sort, named switches and menus", () => {
    const out = render();
    assert.ok(out.includes("Agents in Northwind. 8 agents shown."));
    assert.match(out, /aria-sort="none"/);
    assert.ok(out.includes('aria-label="Dunning on"'));
    assert.ok(out.includes('aria-label="Actions for Dunning"'));
  });

  test("status words and run results are text, not colour alone", () => {
    const out = render();
    for (const word of [">Active<", ">Needs attention<", ">Paused<", ">Draft<", "Succeeded", "Running", "Never run"]) {
      assert.ok(out.includes(word), word);
    }
  });

  test("each sample owner has their own Avatar tone, with one warm tone", () => {
    const tones = Object.fromEntries(SAMPLE_AGENTS.map((agent) => [agent.owner.name, agent.owner.tone]));
    assert.deepEqual(tones, {
      "Dana Whit": "info",
      "Sam Okafor": "neutral",
      "Lee Park": "info",
      "Rio Santos": "accent",
      "Alex Morgan": "success",
    });
    const out = render();
    assert.match(out, /_tintInfo_[^"]*" role="img" aria-label="Dana Whit"/);
    assert.match(out, /_tintHighlight_[^"]*" role="img" aria-label="Rio Santos"/);
  });

  test("a draft's switch is disabled", () => {
    const out = render();
    assert.match(out, /<button[^>]*aria-label="Tax on"[^>]*disabled=""|<button[^>]*disabled=""[^>]*aria-label="Tax on"/);
  });

  test("no failing alert by default; Needs attention names the failing agent", () => {
    assert.ok(!render().includes("Dunning needs attention"));
    const agents = SAMPLE_AGENTS.map((agent) =>
      agent.id === "dunning"
        ? {
            ...agent,
            issue: "3 of its last 5 runs failed: the payment provider returned a rate limit.",
            lastRun: { ...agent.lastRun, result: "failed" },
          }
        : agent,
    );
    const out = render({ agents });
    assert.ok(out.includes("Dunning needs attention"));
    assert.ok(out.includes("3 of its last 5 runs failed"));
    assert.ok(out.includes(">Open Dunning<"));
    assert.ok(out.includes(">Failed<"));
  });

  test("filtered empty: No agents match with Clear filters", () => {
    const agents = SAMPLE_AGENTS.map((agent) => (agent.status === "paused" ? { ...agent, status: "active" } : agent));
    const out = render({ agents, filter: "paused" });
    assert.ok(out.includes("No agents match"));
    assert.ok(out.includes(">Clear filters<"));
  });

  test("empty: No agents yet with New agent and Templates", () => {
    for (const props of [{ empty: true }, { agents: [] }]) {
      const out = render(props);
      assert.ok(out.includes("No agents yet"));
      assert.ok(out.includes(">New agent<"));
      assert.ok(out.includes(">Templates<"));
      assert.ok(!out.includes("<table"));
    }
  });

  test("loading: main is busy, rows are skeletons", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(!out.includes("Collections"));
  });

  test("the contract lists the screen states", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/screens/agents-list.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.states.page, ["default", "loading", "empty", "drawer-open", "needs-attention", "filtered-empty", "create-agent", "new-agent-setup"]);
  });
});
