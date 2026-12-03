/**
 * ScheduledRuns and the ListView item props it needs (metaHint, live). ListView without them renders
 * exactly as before (baseline captured from main); ScheduledRuns renders no time on the server, so the
 * server and first client markup match whatever `now` is. Runs against the built kit (dist).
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

let h;
let render;
let ListView;
let ScheduledRuns;
let logic;
let DEFAULT_KIT_LABELS;
let baseline;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ ListView } = await import("../dist/ui/ListView/ListView.js"));
  ({ ScheduledRuns } = await import("../dist/ui/ScheduledRuns/ScheduledRuns.js"));
  logic = await import("../dist/ui/ScheduledRuns/scheduledRuns.logic.js");
  ({ DEFAULT_KIT_LABELS } = await import("../dist/ui/shared/labels.js"));
  baseline = await import("./fixtures/listview-baseline.items.mjs");
});

/** CSS module class names carry a content hash and line number; compare by the class name alone. */
const normalize = (html) => html.replace(/\b_([A-Za-z][A-Za-z0-9-]*)_[a-z0-9]{5}_\d+\b/g, "$1");

const NOW = Date.UTC(2026, 11, 3, 8, 56);
const MIN = 60_000;
const HOUR = 60 * MIN;
const RUNS = [
  { id: "digest", name: "Daily digest", schedule: "Weekdays at 9:00", state: "active", nextRunAt: NOW + 4 * MIN, lastRun: { result: "done", at: NOW - 3 * HOUR } },
  { id: "sweep", name: "Invoice sweep", schedule: "Every hour", state: "paused", nextRunAt: NOW + HOUR, lastRun: { result: "failed", at: NOW - 2 * HOUR } },
  { id: "triage", name: "Inbox triage", schedule: "Every 15 seconds", state: "running", nextRunAt: NOW + 5000 },
  { id: "backup", name: "Backup check", schedule: "Sundays at 2:00", state: "active", nextRunAt: NOW + 3 * 24 * HOUR, lastRun: { result: "skipped", at: NOW - 4 * 24 * HOUR } },
];

describe("ListView without metaHint or live", () => {
  test("renders exactly what main rendered", () => {
    const expected = JSON.parse(readFileSync(new URL("./fixtures/listview-baseline.json", import.meta.url), "utf8"));
    baseline.CASES.forEach((props, index) => {
      const html = render(h(ListView, { label: "Records", items: baseline.ITEMS, ...props }));
      assert.equal(normalize(html), expected[index], `case ${index}`);
    });
  });

  test("metaHint and live left undefined change nothing", () => {
    const plain = render(h(ListView, { label: "Records", items: baseline.ITEMS }));
    const undef = render(h(ListView, { label: "Records", items: baseline.ITEMS.map((item) => ({ ...item, metaHint: undefined, live: undefined })) }));
    assert.equal(undef, plain);
  });
});

describe("ListView metaHint and live", () => {
  const items = [
    { id: "a", primary: "Daily digest", secondary: "Weekdays at 9:00", meta: "Next in 4 min", metaHint: "Thu 3 Dec, 09:00", note: "Running", live: true },
  ];

  test("metaHint joins the row name after meta and adds no tab stop", () => {
    const html = render(h(ListView, { label: "Runs", items }));
    assert.match(html, /aria-label="Daily digest, Weekdays at 9:00, Running, Next in 4 min, Thu 3 Dec, 09:00"/);
    assert.equal((html.match(/tabindex="0"/g) ?? []).length, 1, "only the row is in the tab order");
    assert.doesNotMatch(html, /role="tooltip"/, "the bubble is not rendered until hover or focus");
  });

  test("live shows the note in ShimmerText, read once", () => {
    const html = render(h(ListView, { label: "Runs", items }));
    assert.match(html, /--shimmer-phase/);
    assert.match(html, />Running</);
  });
});

describe("scheduledRuns logic", () => {
  test("relativeParts rounds down into one unit", () => {
    assert.deepEqual(logic.relativeParts(42_000), { amount: 42, unit: "second" });
    assert.deepEqual(logic.relativeParts(4 * MIN + 59_000), { amount: 4, unit: "minute" });
    assert.deepEqual(logic.relativeParts(5 * HOUR + 12 * MIN), { amount: 5, unit: "hour" });
    assert.deepEqual(logic.relativeParts(3 * 24 * HOUR + 4 * HOUR), { amount: 3, unit: "day" });
    assert.deepEqual(logic.relativeParts(-5000), { amount: 0, unit: "second" });
  });

  test("only active rows show a next run", () => {
    assert.deepEqual(RUNS.filter(logic.showsNextRun).map((run) => run.id), ["digest", "backup"]);
  });

  test("the mark is the state while running or paused, else the last result", () => {
    assert.deepEqual(RUNS.map(logic.markOf), ["done", "paused", "running", "skipped"]);
    assert.equal(logic.markOf({ ...RUNS[0], lastRun: undefined }), "queued");
  });

  test("the clock ticks every second only when a run is close", () => {
    const calm = RUNS.filter((run) => run.state !== "running");
    assert.equal(logic.tickInterval(calm, NOW), 15_000);
    assert.equal(logic.tickInterval(RUNS, NOW), 1000, "a run in progress keeps the clock fresh");
    assert.equal(logic.tickInterval([{ ...RUNS[0], nextRunAt: NOW + 30_000 }], NOW), 1000);
  });

  test("default labels word the times", () => {
    const l = DEFAULT_KIT_LABELS;
    assert.equal(l.nextRun(l.relativeIn(4, "minute")), "Next in 4 min");
    assert.equal(l.lastRunAt(l.runFailed, l.relativeAgo(2, "hour")), "Failed 2 h ago");
    assert.equal(l.relativeIn(0, "second"), "any moment");
    assert.equal(l.relativeAgo(0, "second"), "just now");
    assert.equal(l.runNowFor("Daily digest"), "Run Daily digest now");
    assert.equal(l.scheduleOn("Daily digest"), "Daily digest on schedule");
    assert.equal(l.scheduleCount(1), "1 schedule");
    assert.equal(l.scheduleCount(5), "5 schedules");
    assert.equal(l.running, "Running…");
  });
});

describe("ScheduledRuns", () => {
  const props = { runs: RUNS, onPause() {}, onResume() {}, onRunNow() {}, onCreate() {} };

  test("server markup has no times, whatever now is (no hydration mismatch)", () => {
    const a = render(h(ScheduledRuns, { ...props, now: NOW }));
    const b = render(h(ScheduledRuns, { ...props, now: NOW + 7 * HOUR }));
    const c = render(h(ScheduledRuns, props));
    assert.equal(a, b);
    assert.equal(a, c);
    assert.doesNotMatch(a, /Next |ago|any moment|just now/);
  });

  test("a kit Card: title, count Badge and a ghost New schedule Button", () => {
    const html = render(h(ScheduledRuns, props));
    assert.match(html, /<article[^>]*>/);
    assert.match(html, /<h2[^>]*>Scheduled runs<\/h2>/);
    assert.match(html, />4 schedules</);
    assert.match(html, />New schedule</);
    assert.doesNotMatch(render(h(ScheduledRuns, { runs: RUNS })), /New schedule/);
  });

  test("rows carry name, schedule and the state or result in words; paused says Paused", () => {
    const html = render(h(ScheduledRuns, props));
    assert.match(html, /aria-label="Daily digest, Weekdays at 9:00, Done"/);
    assert.match(html, /aria-label="Invoice sweep, Every hour, Failed, Paused"/);
    assert.match(html, /aria-label="Inbox triage, Every 15 seconds, Running…"/);
    assert.match(html, /aria-label="Backup check, Sundays at 2:00, Skipped"/);
  });

  test("every row gets a Switch named for its schedule, on unless paused", () => {
    const html = render(h(ScheduledRuns, props));
    const switches = [...html.matchAll(/role="switch"[^>]*aria-checked="(true|false)"[^>]*aria-label="([^"]+)"|aria-label="([^"]+)"[^>]*role="switch"[^>]*aria-checked="(true|false)"/g)].map((m) => [m[2] ?? m[3], m[1] ?? m[4]]);
    assert.deepEqual(switches, [
      ["Daily digest on schedule", "true"],
      ["Invoice sweep on schedule", "false"],
      ["Inbox triage on schedule", "true"],
      ["Backup check on schedule", "true"],
    ]);
  });

  test("Run now per row, named per run, disabled while that run is running", () => {
    const html = render(h(ScheduledRuns, props));
    for (const name of ["Daily digest", "Invoice sweep", "Backup check"]) assert.match(html, new RegExp(`aria-label="Run ${name} now"`));
    assert.match(html, /<button[^>]*disabled=""[^>]*aria-label="Run Inbox triage now"|<button[^>]*aria-label="Run Inbox triage now"[^>]*disabled=""/);
  });

  test("no handlers: read only, no Switch, no buttons", () => {
    const html = render(h(ScheduledRuns, { runs: RUNS }));
    assert.doesNotMatch(html, /role="switch"|Run .* now|<button/);
  });

  test("a failed last run is said in danger text; a running one shimmers", () => {
    const html = render(h(ScheduledRuns, { runs: [{ ...RUNS[1], state: "active" }, RUNS[2]] }));
    assert.match(html, /note[^"]*danger/);
    assert.match(html, /--shimmer-phase/);
  });

  test("KitLabels rename the words", async () => {
    const { KitLabelsProvider } = await import("../dist/ui/shared/labels.js");
    const html = render(
      h(
        KitLabelsProvider,
        { labels: { scheduledRuns: "Geplante Läufe", runNowFor: (n) => `${n} jetzt ausführen`, scheduleOn: (n) => `${n} geplant`, paused: "Angehalten" } },
        h(ScheduledRuns, props),
      ),
    );
    assert.match(html, />Geplante Läufe</);
    assert.match(html, /aria-label="Daily digest jetzt ausführen"/);
    assert.match(html, /aria-label="Daily digest geplant"/);
    assert.match(html, /Failed, Angehalten/);
  });
});

describe("ListView actionsReveal hover (CSS)", () => {
  const css = readFileSync(new URL("../ui/ListView/ListView.module.css", import.meta.url), "utf8");
  const rule = (selector) => {
    const at = css.indexOf(selector);
    assert.ok(at >= 0, `missing ${selector}`);
    return css.slice(at, css.indexOf("}", at));
  };

  test("actions are hidden only until the row is hovered or has focus inside it", () => {
    assert.match(rule(".revealActions .actions {"), /opacity: 0/);
    const shown = rule(".revealActions .item:hover .actions,\n.revealActions .item:focus-within .actions {");
    assert.match(shown, /opacity: 1/);
  });

  test("touch screens (hover: none) always show them", () => {
    const at = css.indexOf("@media (hover: none)");
    assert.ok(at >= 0);
    assert.match(css.slice(at, at + 120), /\.revealActions \.actions \{\s*opacity: 1;/);
  });

  test("reduced motion drops the fade and the muted transition", () => {
    const at = css.lastIndexOf("@media (prefers-reduced-motion: reduce) {\n  .mutable");
    assert.ok(at >= 0);
    assert.match(css.slice(at, at + 200), /\.revealActions \.actions \{\s*transition: none;/);
  });
});
