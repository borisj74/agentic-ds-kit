/**
 * AgentSetup: the sentence with sm kit fields, the dry-run ledger by day with rows that open in
 * place, the Tabs / Select filter pair, a failed check, and SetupGuide's Turn on agent as the one
 * solid primary. SSR render through the CSS stub. Runs against the built kit (dist).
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

const sentence = [
  "Every",
  { kind: "select", id: "cadence", ariaLabel: "How often it runs", value: "weekday", options: [{ value: "weekday", label: "weekday" }] },
  "at",
  { kind: "time", id: "time", ariaLabel: "Time it runs", value: "09:00", zone: "London" },
  "it emails a reminder at",
  { kind: "tags", id: "days", ariaLabel: "Days overdue", value: ["3", "10"] },
  "days overdue and asks before anything over",
  { kind: "currency", id: "over", ariaLabel: "Amount that always asks", value: 5000 },
];
const limits = ["It sends at most", { kind: "number", id: "daily", ariaLabel: "Most emails a day", value: 200 }, "emails a day."];

const dryRun = {
  period: "Dry run on 9 Nov – 8 Dec · 48 overdue invoices · nothing sent",
  counts: { all: 48, send: 31, ask: 3, pause: 6, skip: 8 },
  checks: [{ id: "paid", label: "No reminder to a paid invoice", passed: true }],
  actions: [
    {
      id: "a",
      kind: "send",
      day: "Mon 7 Dec · 09:00",
      summary: "Would send reminder 2 to",
      party: "Acme Co",
      reference: "INV-2026-0981",
      amount: "$1,240.00",
      preview: { to: "accounts@acme.example", subject: "INV-2026-0981 is 10 days overdue", body: ["Hi Dana."], note: "Reminder 2 of 3" },
    },
    { id: "b", kind: "pause", day: "Mon 7 Dec · 09:00", summary: "Would pause", party: "Tern Logistics", detail: "open dispute" },
    { id: "c", kind: "skip", day: "Fri 4 Dec · 09:00", summary: "Would skip", party: "Halden & Co" },
  ],
};

const tasks = [
  { id: "say", label: "Say what it does", status: "done" },
  { id: "rehearse", label: "Rehearse on last month", status: "done" },
];

let React;
let renderToStaticMarkup;
let AgentSetup;
let logic;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentSetup } = await import("../dist/ui/AgentSetup/AgentSetup.js"));
  logic = await import("../dist/ui/AgentSetup/agentSetup.logic.js");
});

function render(props = {}) {
  return renderToStaticMarkup(
    React.createElement(AgentSetup, {
      title: "Dunning agent",
      badge: "Draft",
      sentence,
      limits,
      moreSettings: "Quiet hours 18:00-08:00",
      moreSettingsSummary: "quiet 18:00-08:00",
      dryRun,
      onRunDryRun() {},
      onShowMore() {},
      onEditWording() {},
      tasks,
      onTurnOn() {},
      turnOnNote: "You can pause it any time from Agents.",
      ...props,
    }),
  );
}

const count = (text, re) => (text.match(re) ?? []).length;

describe("AgentSetup logic", () => {
  test("groups by day in order, filters by kind and counts what is left", () => {
    assert.deepEqual(logic.groupByDay(dryRun.actions).map((group) => [group.day, group.actions.length]), [
      ["Mon 7 Dec · 09:00", 2],
      ["Fri 4 Dec · 09:00", 1],
    ]);
    assert.deepEqual(logic.filterActions(dryRun.actions, "pause").map((action) => action.id), ["b"]);
    assert.equal(logic.remaining(dryRun, "all"), 45);
    assert.equal(logic.countLine(dryRun), "31 send · 3 ask you · 6 paused · 8 skipped");
    assert.equal(logic.failedChecks(dryRun).length, 0);
  });
});

describe("AgentSetup render", () => {
  test("a section named by its h2, with the Draft badge", () => {
    const html = render();
    const id = html.match(/<section[^>]*aria-labelledby="([^"]+)"/)[1];
    assert.match(html, new RegExp(`<h2 id="${id}"[^>]*>Dunning agent</h2>`));
    assert.ok(html.includes(">Draft<"));
  });

  test("every sentence field is an sm kit control named by its ariaLabel; amounts have no steppers", () => {
    const html = render();
    for (const label of ["How often it runs", "Time it runs", "Days overdue", "Amount that always asks", "Most emails a day"]) {
      assert.ok(html.includes(`aria-label="${label}"`), label);
    }
    assert.ok(html.includes(">London<"));
    assert.ok(!html.includes("Increase value"));
    assert.ok(!html.includes("Decrease value"));
  });

  test("More settings is a closed Collapsible with the mono summary as its description", () => {
    const html = render();
    const metaId = html.match(/<span id="([^"]+)"[^>]*aria-hidden="true">quiet 18:00-08:00<\/span>/)[1];
    assert.match(html, new RegExp(`aria-expanded="false"[^>]*aria-describedby="${metaId}"`));
  });

  test("the ledger groups rows by day; the first row with an email starts open, rows without one have no button", () => {
    const html = render();
    assert.ok(html.includes('aria-label="Mon 7 Dec · 09:00"'));
    assert.ok(html.includes('aria-label="Fri 4 Dec · 09:00"'));
    assert.match(html, /<button[^>]*aria-expanded="true"[^>]*>.*?Would send reminder 2 to/);
    assert.ok(html.includes("INV-2026-0981 is 10 days overdue"));
    assert.ok(html.includes(">Edit wording<"));
    assert.ok(html.includes(">Show 45 more<"));
  });

  test("the filter is a Tabs with counts and a Select with the mono count line (one shows by width)", () => {
    const html = render();
    assert.ok(html.includes('role="tablist"'));
    assert.ok(html.includes("31 send · 3 ask you · 6 paused · 8 skipped"));
  });

  test("Turn on agent is the one solid primary, under the kept list with its note", () => {
    const html = render();
    assert.ok(!html.includes("You’re all set"));
    assert.ok(html.includes("Turn on agent"));
    assert.ok(html.indexOf("Turn on agent") < html.indexOf("You can pause it any time from Agents."));
    assert.equal(count(html, /_solid_\w+ _primary_/g), 1);
  });

  test("a failed check shows a warning Alert; passing checks show none", () => {
    assert.ok(!render().includes("check failed"));
    const failing = { ...dryRun, checks: [{ id: "x", label: "Every open dispute paused", passed: false, detail: "1 missed" }] };
    const html = render({ dryRun: failing });
    assert.ok(html.includes("One check failed"));
    assert.ok(html.includes("Every open dispute paused: 1 missed"));
  });

  test("no dry run is an Empty with Run dry run; an error is LoadError", () => {
    assert.ok(render({ dryRun: undefined }).includes(">Run dry run<"));
    assert.ok(render({ dryRunError: "The dry run could not reach Stripe" }).includes("The dry run could not reach Stripe"));
  });

  test("loading is aria-busy", () => {
    assert.match(render({ loading: true }), /<section[^>]*aria-busy="true"/);
  });
});

describe("AgentSetup catalog", () => {
  test("contract and index entry are a block in Agents; it is exported", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/agentsetup.json", import.meta.url), "utf8"));
    assert.equal(contract.kind, "block");
    assert.ok(contract.props.dryRun.note.includes("checks"));
    const index = JSON.parse(readFileSync(new URL("../contracts/index.json", import.meta.url), "utf8"));
    assert.equal(index.find((entry) => entry.id === "agentsetup")?.level, "block");
    const entry = readFileSync(new URL("../src/index.ts", import.meta.url), "utf8");
    assert.ok(entry.includes('export * from "../ui/AgentSetup";'));
  });

  test("list_components and get_component return it as a block", async () => {
    const { listComponents, getComponent } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "agentsetup");
    assert.equal(row?.name, "AgentSetup");
    assert.equal(row.kind, "block");
    assert.equal(getComponent("AgentSetup").component.id, "agentsetup");
  });

  test("no raw hex in the block's CSS", () => {
    const css = readFileSync(new URL("../ui/AgentSetup/AgentSetup.module.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  });
});
