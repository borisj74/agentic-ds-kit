/**
 * ActivityFeed: day groups, one sentence per event, filters, empty states and Load more. Runs
 * against the built kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports are
 * stubbed so the block renders on the server with react-dom/server.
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

const NOW = Date.UTC(2026, 10, 12, 15, 0); // Thu 12 Nov 2026, 15:00 UTC
const HOUR = 3_600_000;
const maya = { id: "maya", name: "Maya Chen" };
const tomas = { id: "tomas", name: "Tomás Rivera" };
const relay = { id: "relay", name: "Relay", kind: "agent" };

const events = [
  { id: "e1", type: "comment", actor: maya, verb: "commented on", object: "Pricing page copy", at: NOW - 1 * HOUR, detail: "Can we lead with the yearly price?" },
  { id: "e2", type: "run", actor: relay, verb: "finished a run on", object: "Weekly churn report", at: NOW - 3 * HOUR, status: { label: "Failed", tone: "danger" } },
  { id: "e3", type: "change", actor: tomas, verb: "merged", object: "PR #482", at: NOW - 20 * HOUR },
  { id: "e4", type: "member", actor: maya, verb: "invited", object: "Priya Nair", at: new Date(NOW - 26 * HOUR).toISOString() },
  { id: "e5", type: "billing", actor: tomas, verb: "paid", object: "invoice INV-1042", at: NOW - 4 * 24 * HOUR, status: { label: "Paid", tone: "success" } },
];

let logic;
let React;
let renderToStaticMarkup;
let ActivityFeed;

before(async () => {
  logic = await import("../dist/ui/ActivityFeed/activityFeed.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ActivityFeed } = await import("../dist/ui/ActivityFeed/ActivityFeed.js"));
});

function render(props) {
  return renderToStaticMarkup(
    React.createElement(ActivityFeed, { events, now: NOW, timeZone: "UTC", onOpen() {}, onReply() {}, ...props }),
  );
}

describe("ActivityFeed logic", () => {
  test("newest first, grouped Today, Yesterday, then a date", () => {
    const sorted = logic.visibleEvents(events, logic.NO_FILTERS);
    assert.deepEqual(sorted.map((e) => e.id), ["e1", "e2", "e3", "e4", "e5"]);
    const days = logic.groupByDay(sorted, NOW, "en-GB", "UTC");
    assert.deepEqual(
      days.map((d) => [d.label, d.events.length]),
      [["Today", 2], ["Yesterday", 2], ["Sun 8 Nov", 1]],
    );
  });

  test("a date from another year carries the year", () => {
    assert.equal(logic.dayLabel(Date.UTC(2025, 11, 30, 12), NOW, "en-GB", "UTC"), "Tue 30 Dec 2025");
  });

  test("each event is one sentence, agents named as agents", () => {
    assert.equal(
      logic.eventSentence(events[0], NOW, "en-GB", "UTC"),
      "Maya Chen commented on Pricing page copy. Can we lead with the yearly price? Today at 14:00.",
    );
    assert.equal(
      logic.eventSentence(events[1], NOW, "en-GB", "UTC"),
      "Relay, an agent, finished a run on Weekly churn report: Failed. Today at 12:00.",
    );
  });

  test("filters by type and by person, together", () => {
    const byType = logic.visibleEvents(events, { types: ["comment", "member"], people: [] });
    assert.deepEqual(byType.map((e) => e.id), ["e1", "e4"]);
    const both = logic.visibleEvents(events, { types: ["comment", "member"], people: ["tomas"] });
    assert.deepEqual(both, []);
    assert.equal(logic.isFiltered(logic.NO_FILTERS), false);
  });

  test("people before agents, A–Z; counts per type", () => {
    assert.deepEqual(logic.actorsOf(events).map((a) => a.id), ["maya", "tomas", "relay"]);
    assert.deepEqual(logic.typeCounts(events), { comment: 1, change: 1, run: 1, member: 1, billing: 1 });
  });

  test("chip shows the one value, or a count", () => {
    assert.deepEqual(logic.chipState([], String), {});
    assert.deepEqual(logic.chipState(["comment"], (id) => logic.TYPE_PLURAL[id]), { value: "Comments" });
    assert.deepEqual(logic.chipState(["a", "b"], String), { count: 2 });
  });

  test("count line and the Load more announcement", () => {
    assert.equal(logic.summaryLine(5, 5, false), "5 events across the workspace");
    assert.equal(logic.summaryLine(5, 2, true), "2 of 5 events match the filters");
    assert.equal(logic.loadedMessage(3, 3, false, true), "3 more events loaded.");
    assert.equal(logic.loadedMessage(3, 1, true, false), "3 more events loaded, 1 matches the filters. That's all the activity.");
    assert.equal(logic.loadedMessage(0, 0, false, false), "No more activity.");
  });
});

describe("ActivityFeed render", () => {
  test("a labelled section with an h2, day h3s and the filters", () => {
    const html = render();
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"/);
    assert.match(html, /<h2[^>]*>Activity<\/h2>/);
    assert.ok(html.includes("5 events across the workspace"));
    assert.match(html, /<h3[^>]*>Today<span[^>]*aria-hidden="true"> · 2<\/span><span[^>]*>, 2 events<\/span><\/h3>/);
    assert.match(html, /<h3[^>]*>Yesterday/);
    assert.match(html, /role="group" aria-label="Filter activity"/);
    assert.ok(html.includes(">Type<") && html.includes(">Person<"));
    assert.ok(!html.includes("Clear filters"));
  });

  test("each event reads as its sentence; the visual row is hidden", () => {
    const html = render();
    assert.ok(html.includes("Relay, an agent, finished a run on Weekly churn report: Failed. Today at 12:00."));
    assert.equal((html.match(/<li[^>]*tabindex="-1"/g) ?? []).length, 5);
    assert.ok(html.includes('aria-hidden="true"'));
    assert.ok(html.includes(">Agent<") && html.includes(">Failed<"));
  });

  test("Open on every event, Reply only on comments, both named", () => {
    const html = render();
    assert.equal((html.match(/aria-label="Open"/g) ?? []).length, 5);
    assert.equal((html.match(/>Reply</g) ?? []).length, 1);
    assert.match(html, /<button[^>]*id="([^"]+)-open"[^>]*aria-labelledby="\1-open \1-object"/);
    assert.ok(html.includes("to Maya Chen"));
    assert.ok(!render({ onOpen: undefined, onReply: undefined }).includes('aria-label="Open"'));
  });

  test("filters: a picked type shows on its chip and narrows the feed; Clear filters shows", () => {
    const html = render({ filters: { types: ["comment"], people: [] } });
    assert.ok(html.includes("1 of 5 events match the filters"));
    assert.ok(html.includes("Comments"));
    assert.ok(html.includes("Clear filters"));
    assert.ok(!html.includes("Weekly churn report"));
  });

  test("empty states: nothing yet, and nothing matches", () => {
    const none = render({ events: [] });
    assert.ok(none.includes("No activity yet") && !none.includes("Filter activity"));
    const miss = render({ defaultFilters: { types: ["billing"], people: ["maya"] } });
    assert.ok(miss.includes("Nothing matches these filters"));
  });

  test("loading: skeleton feed, then skeleton rows and Loading… under the list", () => {
    const first = render({ events: [], loading: true });
    assert.ok(first.includes("Loading activity") && !first.includes("No activity yet"));
    const more = render({ loading: true, hasMore: true, onLoadMore() {} });
    assert.ok(more.includes("Loading more activity"));
    assert.match(more, /<button[^>]*aria-busy="true"[^>]*>.*Loading…/);
  });

  test("Load more shows only with hasMore and onLoadMore; a polite status region is there", () => {
    assert.ok(render({ hasMore: true, onLoadMore() {} }).includes("Load more"));
    assert.ok(!render({ hasMore: false, onLoadMore() {} }).includes("Load more"));
    assert.ok(!render({ hasMore: true }).includes("Load more"));
    assert.match(render(), /<p role="status"/);
  });
});

describe("ActivityFeed feed rows (polish)", () => {
  test("Avatar tint says kind: agents info, people neutral; the Agent Badge stays", () => {
    const html = render({});
    const relayRow = html.slice(html.indexOf("Weekly churn report"), html.indexOf("PR #482"));
    assert.match(relayRow, /_tintInfo_/);
    assert.ok(relayRow.includes(">Agent<"));
    const mayaRow = html.slice(html.indexOf("Pricing page copy"), html.indexOf("Weekly churn report"));
    assert.match(mayaRow, /_tintNeutral_/);
  });

  test("status Badge carries a tone icon; the type word is read out, not shown", () => {
    const html = render({});
    assert.match(html, /lucide-circle-x[\s\S]*?Failed/);
    assert.match(html, /lucide-circle-check[\s\S]*?Paid/);
    assert.ok(!html.includes(">Agent run<") && !html.includes(">Comment<"));
  });

  test("a mono time per row and a visible day count", () => {
    const html = render({});
    assert.match(html, /<time[^>]*>14:00<\/time>/);
    assert.match(html, /Today<span[^>]*aria-hidden="true"> · 2<\/span>/);
  });

  test("first render comes in still: no data-arrived", () => {
    assert.doesNotMatch(render({}), /data-arrived/);
  });
});

describe("ActivityFeed digest variant (board C)", () => {
  const SINCE = Date.UTC(2026, 10, 11, 18, 0); // Wed 11 Nov, 18:00 UTC
  const digestEvents = [
    { id: "n1", type: "run", actor: relay, verb: "asked for approval on", object: "Refund for Acme Corp", at: NOW - 22 * HOUR, status: { label: "Waiting", tone: "warning" }, needsYou: { reason: "The oldest open item", action: "Review" } },
    { id: "d1", type: "comment", actor: maya, verb: "commented on", object: "Pricing page copy", at: NOW - 1 * HOUR, detail: "Yearly first?" },
    { id: "d2", type: "change", actor: maya, verb: "edited", object: "Q4 launch plan", at: NOW - 19 * HOUR },
    { id: "d3", type: "run", actor: relay, verb: "finished", object: "Weekly churn report", at: NOW - 2 * HOUR, status: { label: "Done", tone: "success" } },
    { id: "d4", type: "change", actor: tomas, verb: "merged", object: "PR #482", at: NOW - 3 * HOUR },
  ];
  const renderDigest = (props = {}) => render({ variant: "digest", events: digestEvents, since: SINCE, ...props });

  test("logic: folds by actor, newest actor first; the line says count and what they touched", () => {
    const sorted = logic.visibleEvents(digestEvents.filter((e) => !e.needsYou), logic.NO_FILTERS);
    const folds = logic.foldsByActor(sorted);
    assert.deepEqual(folds.map((f) => [f.actor.id, f.events.length]), [["maya", 2], ["relay", 1], ["tomas", 1]]);
    assert.equal(logic.foldSummary(folds[0]), "2 events · Pricing page copy, Q4 launch plan");
    assert.equal(logic.foldSummary(folds[1]), "finished Weekly churn report");
    assert.equal(logic.foldToggleLabel(folds[0], false), "Show Maya Chen's 2 events");
    assert.equal(logic.foldToggleLabel(folds[2], true), "Hide Tomás Rivera's 1 event");
  });

  test("the since-line counts the real events and how many need you", () => {
    assert.equal(logic.sinceLabel(SINCE, "en-GB", "UTC"), "Since Wed 18:00");
    assert.match(renderDigest(), /Since Wed 18:00 · 5 events, 1 needs you/);
    assert.match(renderDigest({ since: undefined }), />5 events, 1 needs you</);
  });

  test("Needs you and Everything else are sections labelled by headings with counts", () => {
    const html = renderDigest();
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+-needs)"[\s\S]*?<h3 id="\1"[^>]*>Needs you<span[^>]*aria-hidden="true"> · 1<\/span><span[^>]*>, 1 event<\/span><\/h3>/);
    assert.match(html, /<h3 id="[^"]+-rest"[^>]*>Everything else<span[^>]*aria-hidden="true"> · 4<\/span><span[^>]*>, 4 events<\/span><\/h3>/);
  });

  test("a Needs you row: its reason and one sm outline action named with the object; it reuses onOpen", () => {
    const html = renderDigest();
    assert.ok(html.includes("The oldest open item"));
    const button = html.match(/<button id="([^"]+-n1-action)"[^>]*>/)?.[0] ?? "";
    assert.match(button, /aria-labelledby="[^"]+-n1-action [^"]+-n1-object"/);
    assert.match(button, /_outline_/);
    assert.match(html, /-n1-action"[^>]*>(<span>)?Review</);
    assert.match(html, /id="[^"]+-n1-object"[^>]*>Refund for Acme Corp</);
    assert.ok(!render({ variant: "digest", events: digestEvents, onOpen: undefined }).includes(">Review<"));
  });

  test("folds start closed: a chevron IconButton with aria-expanded and aria-controls, named with the person", () => {
    const html = renderDigest();
    const chevron = html.match(/<button[^>]*aria-label="Show Maya Chen&#x27;s 2 events"[^>]*>/)?.[0] ?? "";
    assert.match(chevron, /aria-expanded="false"/);
    const panel = chevron.match(/aria-controls="([^"]+-fold-maya)"/)?.[1];
    assert.ok(panel);
    assert.match(html, new RegExp(`<ol id="${panel}"[^>]*hidden=""`));
    assert.ok(!html.includes("Yearly first?"), "closed folds render no rows");
    assert.match(html, /lucide-circle-check[\s\S]*?Done/, "a one-event fold shows its Badge");
  });

  test("feed is still the default and keeps day groups", () => {
    const html = render({ events: digestEvents });
    assert.match(html, />Today<span/);
    assert.doesNotMatch(html, />Needs you</);
  });
});

describe("ActivityFeed history variant", () => {
  test("status chip filters on status.label; summary drops 'across the workspace'", () => {
    assert.deepEqual(logic.visibleEvents(events, logic.NO_FILTERS, "Paid").map((e) => e.id), ["e5"]);
    assert.equal(logic.summaryLine(5, 5, false, true), "5 events");
    assert.equal(logic.summaryLine(5, 1, true, true), "1 of 5 events match the filters");
  });

  test("rail rows: no Avatars or actions, time and status word, one sentence each", () => {
    const html = render({ variant: "history" });
    assert.ok(!html.includes('aria-label="Open"') && !html.includes(">Reply<"));
    assert.ok(!html.includes("Filter activity"));
    assert.ok(html.includes("5 events") && !html.includes("across the workspace"));
    assert.ok(html.includes(">Paid<") && html.includes("Relay, an agent, finished a run on Weekly churn report: Failed."));
    assert.ok(html.includes(">13:00<"));
  });

  test("status chips are a SegmentedControl named Filter activity; a chip narrows the feed", () => {
    const html = render({ variant: "history", statusChips: ["Failed", "Paid"], statusChip: "Paid" });
    assert.match(html, /role="radiogroup"[^>]*aria-label="Filter activity"/);
    assert.ok(html.includes(">All<"));
    assert.ok(html.includes("1 of 5 events match the filters"));
    assert.ok(!html.includes("Weekly churn report"));
  });

  test("error: a kit LoadError, Couldn't load activity with Try again; with events it replaces Load more", () => {
    const empty = render({ events: [], error: "Check the connection, then try again.", onRetry() {} });
    assert.ok(empty.includes("Couldn&#x27;t load activity") || empty.includes("Couldn't load activity"));
    assert.match(empty, /data-nistha="loaderror"[^>]*role="alert"|role="alert"[^>]*data-nistha="loaderror"|role="alert"/);
    assert.ok(empty.includes("Try again") && !empty.includes(">Retry<") && !empty.includes("No activity yet"));
    const more = render({ error: "Check the connection, then try again.", hasMore: true, onLoadMore() {} });
    assert.ok(!more.includes("Load more") && more.includes("load activity"));
  });
});

describe("ActivityFeed history order and numbered", () => {
  const before = (html, a, b) => html.indexOf(a) >= 0 && html.indexOf(a) < html.indexOf(b);

  test("default stays newest first with dots, no step numbers", () => {
    const html = render({ variant: "history" });
    assert.ok(before(html, "Pricing page copy", "invoice INV-1042"));
    assert.ok(!html.includes("Step 1."));
  });

  test("order oldest lists days and events oldest first", () => {
    const html = render({ variant: "history", order: "oldest" });
    assert.ok(before(html, "invoice INV-1042", "Priya Nair"));
    assert.ok(before(html, "Priya Nair", "PR #482"));
    assert.ok(before(html, "Weekly churn report", "Pricing page copy"));
  });

  test("numbered: 1 for the oldest whatever the order, tone rings, Step in the sentence", () => {
    const html = render({ variant: "history", order: "oldest", numbered: true });
    assert.ok(html.includes("Step 1. Tomás Rivera paid invoice INV-1042"));
    assert.ok(html.includes("Step 5. Maya Chen commented on Pricing page copy"));
    assert.match(html, /class="[^"]*stepDanger[^"]*"[^>]*>4</);
    assert.match(html, /class="[^"]*stepLatest[^"]*"[^>]*>5</);
    const newest = render({ variant: "history", numbered: true });
    assert.ok(newest.includes("Step 5. Maya Chen commented") && before(newest, "Step 5.", "Step 1."));
  });

  test("order and numbered do nothing outside history", () => {
    const html = render({ order: "oldest", numbered: true });
    assert.ok(!html.includes("Step 1.") && before(html, "Pricing page copy", "invoice INV-1042"));
  });
});

describe("ActivityFeed focus ring", () => {
  const css = readFileSync(new URL("../ui/ActivityFeed/ActivityFeed.module.css", import.meta.url), "utf8");
  const rule = (selector) => {
    const at = css.indexOf(`\n${selector} {`);
    assert.ok(at >= 0, `missing ${selector}`);
    return css.slice(at, css.indexOf("}", at));
  };

  test("history: rounded, outside the row, and only on :focus-visible", () => {
    assert.match(rule(".historyEvent:focus-visible"), /outline: none/);
    const ring = rule(".historyEvent:focus-visible::after");
    assert.match(ring, /outline: var\(--border-focus-width\) solid var\(--focus-ring\)/);
    assert.match(ring, /outline-offset: var\(--space-1\)/);
    assert.match(ring, /border-radius: var\(--radius-control-md\)/);
    assert.ok(!/\.historyEvent:focus(?!-visible)/.test(css));
  });

  test("history: the ring stops above the gap to the next row, which the last row does not have", () => {
    assert.match(rule(".historyEvent:focus-visible::after"), /inset: 0 0 var\(--space-4\)/);
    assert.match(rule(".historyBody"), /padding-block-end: var\(--space-4\)/);
    assert.match(rule(".historyEvent:last-child:focus-visible::after"), /inset-block-end: 0/);
  });

  test("default: inset on :focus, so the clipped list never cuts it, and never on history rows", () => {
    const ring = rule(".event:not(.historyEvent):focus");
    assert.match(ring, /outline-offset: calc\(-1 \* var\(--border-focus-width\)\)/);
    assert.ok(!/\.event:focus/.test(css));
  });
});

describe("ActivityFeed in the catalog (MCP)", () => {
  test("list_components and get_component return it as a block", async () => {
    const { getComponent, listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "activityfeed");
    assert.equal(row?.name, "ActivityFeed");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Productivity");
    const { component } = getComponent("ActivityFeed");
    assert.equal(component.import, 'import { ActivityFeed } from "agentic-ds-kit";');
  });
});
