/**
 * RunLanes and RunHandoffsScreen: step columns, connector tones and paths, the text equivalent
 * (a list of tasks per agent with their states), gate naming, and the screen's states. Runs
 * against the built kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports are
 * stubbed so the pieces render on the server with react-dom/server.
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

const agents = [
  { id: "you", name: "You", role: "Owner", person: { initials: "AM" } },
  { id: "plan", name: "Planner", role: "Splits the work" },
  { id: "code", name: "Coder" },
  { id: "docs", name: "Writer" },
];

const tasks = [
  { id: "start", agentId: "you", title: "Run start", kind: "start", status: "done", next: ["split"] },
  { id: "split", agentId: "plan", title: "Split into tasks", status: "done", duration: "14s", next: ["fix", "draft"] },
  { id: "fix", agentId: "code", title: "Fix rounding", status: "failed", duration: "41s", next: ["gate"] },
  { id: "draft", agentId: "docs", title: "Draft changelog", status: "running", next: ["gate"] },
  { id: "gate", agentId: "you", title: "Approve deploy", kind: "gate", status: "waiting", next: ["ship"] },
  { id: "ship", agentId: "code", title: "Ship it", status: "pending" },
];

let logic;
let React;
let renderToStaticMarkup;
let RunLanes;
let RunHandoffsScreen;
let SAMPLE_HANDOFFS;

before(async () => {
  logic = await import("../dist/ui/RunLanes/runLanes.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ RunLanes } = await import("../dist/ui/RunLanes/RunLanes.js"));
  ({ RunHandoffsScreen } = await import("../dist/ui/RunHandoffsScreen/RunHandoffsScreen.js"));
  ({ SAMPLE_HANDOFFS } = await import("../dist/ui/RunHandoffsScreen/runHandoffs.sample.js"));
});

describe("RunLanes logic", () => {
  test("a task's column is one more than its latest incoming task", () => {
    const columns = logic.columnsOf(tasks);
    assert.deepEqual(Object.fromEntries(columns), { start: 0, split: 1, fix: 2, draft: 2, gate: 3, ship: 4 });
  });

  test("a loop in next does not hang", () => {
    const loop = [
      { id: "a", agentId: "x", title: "A", status: "done", next: ["b"] },
      { id: "b", agentId: "x", title: "B", status: "done", next: ["a"] },
    ];
    const columns = logic.columnsOf(loop);
    assert.equal(columns.size, 2);
  });

  test("connector tone follows the target: waiting caution, planned dashed, running primary", () => {
    const tone = (id) => logic.edgeToneOf(tasks.find((task) => task.id === id));
    assert.equal(tone("gate"), "attention");
    assert.equal(tone("ship"), "planned");
    assert.equal(tone("draft"), "active");
    assert.equal(tone("fix"), "default");
  });

  test("elbow paths: straight on one row, one turn with round corners across rows", () => {
    assert.equal(logic.elbowPath(0, 10, 100, 10, 88, 4), "M 0 10 H 100");
    const path = logic.elbowPath(0, 10, 100, 60, 88, 4);
    assert.match(path, /^M 0 10 H 84 Q 88 10 88 14 V 56 Q 88 60 92 60 H 100$/);
  });

  test("the gate's subject names Approve and Reject", () => {
    assert.equal(logic.subjectOf("Approve deploy"), "deploy");
    assert.equal(logic.subjectOf("Changelog draft"), "Changelog draft");
  });
});

describe("RunLanes render", () => {
  const html = () => renderToStaticMarkup(React.createElement(RunLanes, { agents, tasks }));

  test("a named section with a list of tasks per agent", () => {
    const out = html();
    assert.match(out, /<section[^>]*aria-labelledby/);
    assert.match(out, /<h2[^>]*>Run lanes<\/h2>/);
    assert.match(out, /<ol/);
    for (const agent of agents) assert.ok(out.includes(`aria-label="${agent.name} tasks"`), agent.name);
  });

  test("cards say title, status word and duration; status is never colour alone", () => {
    const out = html();
    assert.ok(out.includes('aria-label="Split into tasks, Done, 14s"'));
    assert.ok(out.includes('aria-label="Fix rounding, Failed, 41s"'));
    assert.ok(out.includes('aria-label="Ship it, Planned"'));
    assert.ok(out.includes('aria-label="Approval: Approve deploy, Needs you"'));
    assert.ok(out.includes("Run start, Done"));
  });

  test("the board is a focusable region that scrolls sideways", () => {
    assert.match(html(), /role="region"[^>]*aria-label="Run lanes, scrolls sideways"[^>]*tabindex="0"/);
  });

  test("loading: aria-busy and one Loading label", () => {
    const out = renderToStaticMarkup(React.createElement(RunLanes, { agents, tasks: [], loading: true }));
    assert.match(out, /aria-busy="true"/);
    assert.equal(out.split("Loading run lanes").length - 1, 1);
  });

  test("the frame, the pinned lane column and its scrolled border use semantic tokens, inline-start/end", () => {
    const css = readFileSync(new URL("../ui/RunLanes/RunLanes.module.css", import.meta.url), "utf8");
    const rule = (selector) => css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.[\]]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
    const root = rule(".root");
    assert.match(root, /background-color: var\(--surface-muted\)/);
    assert.match(root, /border: var\(--border-width-thin\) solid var\(--border-faint\)/);
    assert.match(root, /border-radius: var\(--radius-surface-md\)/);
    assert.match(root, /padding: var\(--space-3\)/);
    const agent = rule(".agent");
    assert.match(agent, /position: sticky/);
    assert.match(agent, /inset-inline-start: 0/);
    assert.match(agent, /background-color: var\(--surface-muted\)/);
    assert.match(agent, /border-inline-end: [^;]*transparent/);
    assert.match(rule(".scroller[data-scrolled] .agent"), /border-inline-end-color: var\(--border-faint\)/);
    assert.match(rule(".scroller"), /scroll-padding-inline-start: var\(--run-lane-agent\)/);
    assert.doesNotMatch(css, /border-(left|right)\b|\b(left|right):/);
  });

  test("unscrolled on the server: no data-scrolled; connectors end without a dot", () => {
    assert.ok(!html().includes("data-scrolled"));
    // Lucide icons draw circles too, so read the connector source: no dot at a connector's start.
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(source, /<circle\b/);
  });

  test("live flow: the dot is never in the server markup, aria-hidden in the connector svg, and only for running targets", () => {
    const live = renderToStaticMarkup(
      React.createElement(RunLanes, {
        agents: [{ id: "a", name: "A" }, { id: "b", name: "B" }],
        tasks: [
          { id: "one", agentId: "a", title: "Plan", status: "done", next: ["two"] },
          { id: "two", agentId: "b", title: "Build", status: "running" },
        ],
      }),
    );
    assert.ok(!/<circle[^>]*r="3"/.test(live));
    assert.match(live, /<svg[^>]*aria-hidden="true"[^>]*focusable="false"/);
    // The running step keeps its accessible name; the dot adds nothing to it.
    assert.ok(live.includes('aria-label="Build, Running"'));
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.match(source, /if \(edge\.target\.status !== "running"\) return null;/);
    const css = readFileSync(new URL("../ui/RunLanes/RunLanes.module.css", import.meta.url), "utf8");
    assert.match(css, /\.connectors \{[^}]*pointer-events: none;/);
  });

  test("lucide icons keep the default stroke", () => {
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.ok(!/strokeWidth=\{(?!ICON_STROKE)/.test(source));
  });
});

describe("RunHandoffsScreen", () => {
  const render = (props = {}) => renderToStaticMarkup(React.createElement(RunHandoffsScreen, props));

  test("renders its own main named by the run, with the sample run when no data is passed", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Run: Ship the billing fix"/);
    assert.ok(out.includes("Ship the billing fix"));
    assert.ok(out.includes('aria-label="Handoffs"'));
  });

  test("header: Runs breadcrumbs, the waiting status line, Copy run link and Stop run", () => {
    const out = render();
    assert.match(out, /<nav[^>]*aria-label="Breadcrumb"/);
    assert.ok(out.includes(">Runs<"));
    const text = out.replace(/<[^>]*>/g, "");
    assert.ok(text.includes("Waiting for you to approve the deploy · 6 of 9 steps done"));
    assert.ok(out.includes("Copy run link"));
    assert.ok(out.includes("Stop run"));
    assert.ok(!out.includes("All runs"));
  });

  test("the decision card comes first, named by its title, with the exact command", () => {
    const out = render();
    const card = out.indexOf("Deploy to production?");
    assert.ok(card > 0 && card < out.indexOf("Approval: Approve deploy"));
    assert.match(out, /<article[^>]*aria-labelledby="([^"]+)"[\s\S]*?<h3[^>]*id="\1"[^>]*>[\s\S]*?Deploy to production\?/);
    assert.ok(out.includes("Tester handed you a green build: the suite failed once on rounding"));
    assert.ok(out.includes("vercel deploy --prod"));
    assert.ok(out.includes("main @ 3f2a91c · Patch v2 · 24 of 24 tests pass"));
    assert.ok(out.includes("northwind / production"));
    assert.ok(out.includes(">Reject<"));
  });

  test("Approve shows once: on the card, not on the needs-you row", () => {
    const out = render();
    assert.equal(out.split(">Approve<").length - 1, 1);
    assert.ok(out.includes("Needs you"));
  });

  test("no card while loading, when empty, without detail, or with nothing that needs you", () => {
    const [ask, ...rest] = SAMPLE_HANDOFFS;
    assert.ok(!render({ loading: true }).includes("Deploy to production?"));
    assert.ok(!render({ empty: true }).includes("Deploy to production?"));
    assert.ok(!render({ handoffs: [{ ...ask, detail: undefined }, ...rest] }).includes("Deploy to production?"));
    assert.ok(!render({ handoffs: rest }).includes("Deploy to production?"));
  });

  test("one solid primary Button: the card's Approve; the gate's Approve is outline", () => {
    // CSS modules are stubbed here, so read the sources: a Button with no appearance is solid primary.
    const screen = readFileSync(new URL("../ui/RunHandoffsScreen/RunHandoffsScreen.tsx", import.meta.url), "utf8");
    const lanes = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    const solid = (source) => (source.match(/<Button\b[^>]*>/gs) ?? []).filter((tag) => !/appearance=/.test(tag));
    assert.equal(solid(screen).length, 0);
    assert.equal(solid(lanes).length, 0);
    const cards = screen.match(/<ApprovalCard\b[^>]*>/gs) ?? [];
    assert.equal(cards.length, 1);
    assert.doesNotMatch(cards[0], /approveAppearance/);
  });

  test("chevrons are named by what they show", () => {
    assert.ok(render().includes('aria-label="Show Patch v2 in the lanes"'));
  });

  test("workspace and user reach the app nav brand and account menu", () => {
    const out = render({ workspace: { name: "Acme Ops" }, user: { name: "Sam Lee", email: "sam@acme.example" } });
    assert.ok(out.includes("Acme Ops"));
    // The rail's account trigger is the avatar, named by the user; the email shows in the menu header.
    assert.ok(out.includes("Sam Lee"));
    assert.ok(!out.includes("Alex Morgan"));
    const sample = render();
    assert.ok(sample.includes("Northwind") && sample.includes("Alex Morgan"));
  });

  test("the app nav is a single SideNav, closed to an icon rail, with the account menu at its foot", () => {
    const out = render({ user: { name: "Sam Lee", email: "sam@acme.example" } });
    assert.doesNotMatch(out, /_railSubnav_/);
    assert.match(out, /<aside[^>]*class="[^"]*_rootClosed_/);
    // The Toggle names its action and carries the state; it controls the rail.
    assert.match(out, /aria-expanded="false" aria-controls="([^"]+)"[^>]*aria-label="Expand sidebar"/);
    // Named by the user plus the presence word (the signed-in user reads online).
    assert.match(out, /aria-label="Sam Lee, Online"[^>]*aria-haspopup="menu"|aria-haspopup="menu"[^>]*aria-label="Sam Lee, Online"/);
  });

  test("the account trigger shows the user's photo", () => {
    const out = render({ user: { name: "Sam Lee", email: "sam@acme.example", src: "/faces/sam.jpg" } });
    assert.ok(out.includes('src="/faces/sam.jpg"'));
  });

  test("empty: No handoffs yet, lanes keep the start mark", () => {
    const out = render({ empty: true });
    assert.ok(out.includes("No handoffs yet"));
    assert.ok(out.includes("Run start, Done"));
    assert.ok(!out.includes("Split into tasks"));
  });

  test("loading: main is busy and there is no Stop run", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(!out.includes("Stop run"));
  });
});
