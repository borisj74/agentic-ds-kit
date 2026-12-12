/**
 * DashboardPattern: the chart finding, the demo chart notes and the KPI tiles on the demo data. The pattern
 * is copy-in source (not in dist), so this transpiles the two plain TS files it needs into a temp folder.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import ts from "typescript";

const dir = join(dirname(fileURLToPath(import.meta.url)), "../patterns/DashboardPattern");
const out = mkdtempSync(join(tmpdir(), "dashboard-text-"));
let data;
let text;

function transpile(name) {
  const source = readFileSync(join(dir, `${name}.ts`), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  });
  writeFileSync(join(out, `${name}.mjs`), outputText.replace(/from "\.\/([\w-]+)"/g, 'from "./$1.mjs"'));
}

before(async () => {
  transpile("dashboard-data");
  transpile("metricText");
  data = await import(pathToFileURL(join(out, "dashboard-data.mjs")).href);
  text = await import(pathToFileURL(join(out, "metricText.mjs")).href);
});

after(() => rmSync(out, { recursive: true, force: true }));

const byId = (period, granularity) => Object.fromEntries(data.metricsFor(period, granularity).map((m) => [m.id, m]));

describe("DashboardPattern chart finding", () => {
  test("MRR, last 3 months: up $40.6k since August, $7.4k short of target, as on the board", () => {
    const labels = data.labelsFor("3m", "weekly");
    assert.equal(text.sinceFor(labels[0]), "August");
    assert.equal(text.findingFor(byId("3m", "weekly").mrr, "August"), "Up $40.6k since August, $7.4k short of target");
  });

  test("names the reference by its first word and says which side of it the line is", () => {
    const m = byId("3m", "weekly");
    assert.equal(text.findingFor(m.overdue, "August"), "Up $12.7k since August, $8.9k over limit");
    assert.equal(text.findingFor(m.failed, "August"), "Down $2.2k since August, $830 under limit");
    assert.equal(text.findingFor(m.collected, "August"), "Up $44.6k since August, $13.6k short of goal");
  });

  test("the figure is good news or bad news by the delta's tone", () => {
    const m = byId("3m", "weekly");
    assert.deepEqual(text.findingParts(m.mrr, "August"), { lead: "Up", figure: "$40.6k", rest: " since August, $7.4k short of target", good: true });
    assert.equal(text.findingParts(m.overdue).good, false);
    assert.equal(text.findingParts(m.failed).good, true);
  });

  test("flat, at the reference, without since, and with no points", () => {
    const mrr = byId("3m", "weekly").mrr;
    assert.equal(text.findingFor({ ...mrr, series: { current: [420000, 420000], previous: [] } }), "Flat, at target");
    assert.equal(text.findingFor({ ...mrr, series: { current: [410000, 420000], previous: [] } }), "Up $10k, at target");
    assert.equal(text.findingFor({ ...mrr, series: { current: [], previous: [] } }), "MRR");
  });

  test("sinceFor names a month label in full and passes other labels through", () => {
    assert.equal(text.sinceFor("Dec"), "December");
    assert.equal(text.sinceFor("Week 1"), "Week 1");
  });
});

describe("DashboardPattern chart notes", () => {
  test("MRR, 3 months weekly: the price change pin on Oct 16 and the pace to the target", () => {
    const notes = data.chartNotesFor(byId("3m", "weekly").mrr, "3m", "weekly");
    assert.deepEqual(notes.annotations, [{ index: 7, label: "Pro price change", value: "+$9.2k" }]);
    assert.equal(notes.why, "The Pro price change on Oct 16 added $9.2k of it. At this pace MRR reaches $420k in the week of Dec 11.");
    assert.equal(notes.whyShort, "The Pro price change on Oct 16 added $9.2k of it.");
  });

  test("no pin when Oct 16 is not on the axis, and no notes for other metrics", () => {
    assert.deepEqual(data.chartNotesFor(byId("30d", "daily").mrr, "30d", "daily").annotations, []);
    assert.equal(data.chartNotesFor(byId("3m", "weekly").overdue, "3m", "weekly"), undefined);
  });

  test("Needs attention groups carry their count and total", () => {
    assert.deepEqual(
      data.NEEDS_ATTENTION_GROUPS.map((group) => group.label),
      ["Failed payments · 3 · $1,670", "Cards expiring · 2 · $1,710"],
    );
  });
});

describe("DashboardPattern KPI tiles", () => {
  test("phone labels: the first word and the count", () => {
    assert.deepEqual(
      data.metricsFor("3m", "weekly").map((m) => text.compactLabel(m.label)),
      ["MRR", "Collected", "Overdue · 14", "Failed · 3"],
    );
  });

  test("goodWhen from the delta's tone: MRR and Collected up, Overdue and Failed payments down", () => {
    const m = byId("3m", "weekly");
    assert.equal(text.goodWhenFor(m.mrr), "up");
    assert.equal(text.goodWhenFor(m.collected), "up");
    assert.equal(text.goodWhenFor(m.overdue), "down");
    assert.equal(text.goodWhenFor(m.failed), "down");
    assert.equal(text.goodWhenFor({ ...m.mrr, deltaTone: "neutral" }), undefined);
  });
});

describe("DashboardPattern KPI arrows", () => {
  test("from the delta's sign: MRR, Collected and Overdue up; Failed payments (2 fewer) down from its line", () => {
    const m = byId("3m", "weekly");
    assert.equal(text.trendFor(m.mrr), "up");
    assert.equal(text.trendFor(m.collected), "up");
    assert.equal(text.trendFor(m.overdue), "up");
    assert.equal(text.trendFor(m.failed), "down");
  });

  test("a minus sign is down; an unsigned delta on a flat line is flat", () => {
    const mrr = byId("3m", "weekly").mrr;
    assert.equal(text.trendFor({ ...mrr, delta: "−2.1%" }), "down");
    assert.equal(text.trendFor({ ...mrr, delta: "-2.1%" }), "down");
    assert.equal(text.trendFor({ ...mrr, delta: "same", series: { current: [5, 5], previous: [] } }), "flat");
  });
});
