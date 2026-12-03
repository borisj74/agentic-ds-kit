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
    assert.equal(l.scheduleOn("Daily digest"), "Daily digest on schedule");
    assert.equal(l.scheduleCount(1), "1 schedule");
    assert.equal(l.scheduleCount(5), "5 schedules");
    assert.equal(l.running, "Running…");
  });
});

describe("ScheduledRuns", () => {
  const props = { runs: RUNS, onPause() {}, onResume() {}, onCreate() {} };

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

  test("the Switch is the only row control: no Run now or other row button", () => {
    const html = render(h(ScheduledRuns, props));
    assert.doesNotMatch(html, /Run .* now|aria-label="Run now"/);
    const list = html.slice(html.indexOf('role="list"'));
    const buttons = [...list.matchAll(/<button[^>]*>/g)].map((m) => m[0]);
    assert.ok(buttons.length > 0);
    for (const b of buttons) assert.match(b, /role="switch"/, "every button in the rows is a Switch");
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
        { labels: { scheduledRuns: "Geplante Läufe", scheduleOn: (n) => `${n} geplant`, paused: "Angehalten" } },
        h(ScheduledRuns, props),
      ),
    );
    assert.match(html, />Geplante Läufe</);
    assert.match(html, /aria-label="Daily digest geplant"/);
    assert.match(html, /Failed, Angehalten/);
  });
});

describe("ListView metaKey", () => {
  test("a keyed meta keeps its slot while empty and sits in one BlurCrossfade cell", () => {
    const empty = render(h(ListView, { label: "Runs", items: [{ id: "a", primary: "Daily digest", metaKey: "next" }] }));
    assert.match(empty, /metaSlot/);
    const full = render(h(ListView, { label: "Runs", items: [{ id: "a", primary: "Daily digest", meta: "Paused", metaKey: "paused" }] }));
    assert.match(full, /metaSlot[\s\S]*>Paused</);
    assert.doesNotMatch(render(h(ListView, { label: "Runs", items: [{ id: "a", primary: "Daily digest" }] })), /metaSlot/, "no metaKey, no slot");
  });

  test("with metaKey, live shimmers meta and leaves note plain", () => {
    const html = render(h(ListView, { label: "Runs", items: [{ id: "a", primary: "Digest", note: "Done 2 h ago", meta: "Running…", metaKey: "running", live: true }] }));
    assert.match(html, /--shimmer-phase/);
    assert.match(html, />Done 2 h ago</, "note stays plain text");
    assert.ok(html.indexOf("--shimmer-phase") > html.indexOf("metaSlot"), "the shimmer is inside the meta slot");
  });
});

describe("ScheduledRuns rows keep their shape across states", () => {
  const base = { id: "digest", name: "Daily digest", schedule: "Weekdays at 9:00", lastRun: { result: "done", at: NOW - HOUR } };
  const row = (run) => {
    const html = render(h(ScheduledRuns, { runs: [run], onPause() {}, onResume() {} }));
    return html.slice(html.indexOf('role="listitem"'));
  };

  test("idle, running, failed and paused rows have the same slots: icon cell, two lines, meta slot, Switch", () => {
    const states = [
      { ...base, state: "active", nextRunAt: NOW + HOUR },
      { ...base, state: "running" },
      { ...base, state: "active", nextRunAt: NOW + HOUR, lastRun: { result: "failed", at: NOW } },
      { ...base, state: "paused" },
    ].map(row);
    const slots = (html) => ["_leading_", "_primary_", "_secondary_", "metaSlot", 'role="switch"'].map((slot) => html.split(slot).length - 1);
    const first = slots(states[0]);
    assert.ok(first.every((n) => n >= 1), `every slot is there: ${first}`);
    for (const html of states) assert.deepEqual(slots(html), first);
  });

  test("names and lines are truncated, never wrapped", () => {
    assert.match(row({ ...base, state: "active" }), /truncate|title="Daily digest/);
  });
});

describe("ScheduledRuns meta width", () => {
  test("the slot is sized from Running…, Paused and a next run at its widest", () => {
    const texts = logic.metaTexts(DEFAULT_KIT_LABELS);
    for (const text of ["Running…", "Paused", "Next any moment", "Next in 59 min", "Next in 59 s", "Next in 23 h", "Next in 99 d"]) {
      assert.ok(texts.includes(text), text);
    }
  });

  test("follows KitLabels", () => {
    const texts = logic.metaTexts({ ...DEFAULT_KIT_LABELS, paused: "Vorübergehend angehalten" });
    assert.ok(texts.includes("Vorübergehend angehalten"));
  });

  test("no width on the server, so server and first client markup match", () => {
    const html = render(h(ScheduledRuns, { runs: RUNS, onPause() {}, onResume() {} }));
    assert.doesNotMatch(html, /--listview-meta-width/);
  });
});

describe("ScheduledRuns layout CSS", () => {
  const css = readFileSync(new URL("../ui/ScheduledRuns/ScheduledRuns.module.css", import.meta.url), "utf8");
  const list = readFileSync(new URL("../ui/ListView/ListView.module.css", import.meta.url), "utf8");
  const rule = (src, selector) => {
    const at = src.indexOf(`${selector} {`);
    assert.ok(at >= 0, `missing ${selector}`);
    return src.slice(at, src.indexOf("}", at));
  };

  test("the status icon cell is a fixed icon-size grid cell (BlurCrossfade stacks the layers)", () => {
    const mark = rule(css, ".mark");
    assert.match(mark, /width: var\(--icon-size-sm\)/);
    assert.match(mark, /height: var\(--icon-size-sm\)/);
    assert.doesNotMatch(mark, /display:/, "must not override BlurCrossfade's inline-grid");
  });

  test("the keyed meta slot takes one fixed width from --listview-meta-width", () => {
    assert.match(rule(list, ".metaSlot"), /width: var\(--listview-meta-width, auto\)/);
  });

  test("the keyed meta is one line with a fixed height and an ellipsis", () => {
    assert.match(rule(list, ".metaSlot"), /height: calc\(var\(--type-size-caption\) \* var\(--type-line-body\)\)/);
    const text = rule(list, ".metaText");
    assert.match(text, /white-space: nowrap/);
    assert.match(text, /text-overflow: ellipsis/);
  });
});

describe("ScheduledRuns rows stay inside the Card's corners", () => {
  const css = readFileSync(new URL("../ui/ScheduledRuns/ScheduledRuns.module.css", import.meta.url), "utf8");
  const rule = (selector) => {
    const at = css.indexOf(`${selector} {`);
    assert.ok(at >= 0, `missing ${selector}`);
    return css.slice(at, css.indexOf("}", at));
  };

  test("the last row takes the Card's inner radius at the bottom, so the hover wash and ring follow it", () => {
    const last = rule('.list [role="listitem"]:last-child > :first-child');
    assert.match(last, /border-bottom-left-radius: var\(--card-inner-radius\)/);
    assert.match(last, /border-bottom-right-radius: var\(--card-inner-radius\)/);
  });

  test("only the kit ring shows on a focused row, not the browser's square outline", () => {
    assert.match(rule('.list [role="listitem"]:focus-visible'), /outline: none/);
  });

  test("the list is not clipped (the fix is the corner radius, so focus rings and menus are never cut)", () => {
    assert.doesNotMatch(rule('.list [role="listitem"]:last-child > :first-child'), /overflow/);
    assert.doesNotMatch(css.slice(0, css.indexOf(".srOnly")), /overflow: (hidden|clip)/);
  });
});

describe("ScheduledRuns status icons share one silhouette and one centred slot", () => {
  const states = {
    idle: { state: "active", nextRunAt: NOW + HOUR },
    paused: { state: "paused" },
    running: { state: "running" },
    done: { state: "active", lastRun: { result: "done", at: NOW } },
    failed: { state: "active", lastRun: { result: "failed", at: NOW } },
    skipped: { state: "active", lastRun: { result: "skipped", at: NOW } },
  };
  const icon = (extra) => {
    const html = render(h(ScheduledRuns, { runs: [{ id: "a", name: "Digest", schedule: "Daily", ...extra }], onPause() {}, onResume() {} }));
    const svg = html.match(/<svg[^>]*>/)[0];
    return { cls: svg.match(/lucide-([a-z-]+)/g)?.find((c) => c !== "lucide-icon"), w: svg.match(/width="(\d+)"/)[1], h: svg.match(/height="(\d+)"/)[1] };
  };

  test("every state is a circled 16px Lucide icon (pause is CirclePause, not a bare Pause)", () => {
    const seen = Object.fromEntries(Object.entries(states).map(([name, extra]) => [name, icon(extra)]));
    for (const [name, { cls, w, h }] of Object.entries(seen)) {
      assert.equal(w, "16", name);
      assert.equal(h, "16", name);
      assert.match(cls, /^lucide-(circle|loader-circle)/, `${name}: ${cls}`);
    }
    assert.equal(seen.paused.cls, "lucide-circle-pause");
  });

  test("the slot centres whatever icon it holds", () => {
    const css = readFileSync(new URL("../ui/ScheduledRuns/ScheduledRuns.module.css", import.meta.url), "utf8");
    const at = css.indexOf(".mark {");
    assert.match(css.slice(at, css.indexOf("}", at)), /place-items: center/);
  });
});

describe("Pressing the Switch never moves the row", () => {
  const list = readFileSync(new URL("../ui/ListView/ListView.module.css", import.meta.url), "utf8");
  const own = readFileSync(new URL("../ui/ScheduledRuns/ScheduledRuns.module.css", import.meta.url), "utf8");
  const rule = (src, selector) => {
    const at = src.indexOf(`${selector} {`);
    assert.ok(at >= 0, `missing ${selector}`);
    return src.slice(at, src.indexOf("}", at));
  };

  test("a ListView row does not sink while its toggle Switch is pressed", () => {
    assert.match(rule(list, ".row:has(.toggle:active)"), /transform: none/);
  });

  test("ScheduledRuns rows never sink on press (a row does nothing on click)", () => {
    assert.match(rule(own, '.list [role="listitem"] > :first-child:active'), /transform: none/);
  });
});
