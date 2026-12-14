/**
 * AuditLogScreen: the landmarks and h1, the header controls, the filters with counts, the Table
 * caption and columns, time elements, actions in words, on behalf of, row menus, the drawer with
 * what changed, Load more, and the loading, empty and filtered empty states. Runs against the built
 * kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports are stubbed so the pieces
 * render on the server.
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
let AuditLogScreen;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AuditLogScreen } = await import("../dist/ui/AuditLogScreen/AuditLogScreen.js"));
  SAMPLE = await import("../dist/ui/AuditLogScreen/auditLog.sample.js");
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(AuditLogScreen, props));
const ALL = { actorKind: "all", query: "", actorId: "all", action: "all", resource: "all" };

describe("AuditLogScreen", () => {
  test("own main named Audit log, h1, subtitle and the app nav with Audit log", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Audit log"/);
    assert.match(out, /<h1[^>]*>Audit log<\/h1>/);
    assert.ok(out.includes("Every action by people and agents in Northwind · 20 events"));
    assert.ok(out.includes('aria-label="App"'));
    assert.ok(out.includes(">Preferences<"));
  });

  test("header: Export CSV and a date range", () => {
    const out = render();
    assert.ok(out.includes(">Export CSV<"));
    assert.ok(out.includes("2026-11-14") || out.includes("Nov 14"));
  });

  test("filters: a search landmark, the counts in words, search and the three Selects", () => {
    const out = render();
    assert.match(out, /role="search"[^>]*aria-label="Filter events"|aria-label="Filter events"[^>]*role="search"/);
    for (const label of ["All 20", "People 12", "Agents 6", "System 2"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes('aria-label="Search events"'));
    for (const name of ["Actor", "Action type", "Resource"]) assert.ok(out.includes(`aria-label="${name}"`), name);
  });

  test("table: caption, time elements with datetime and title, actions in words, on behalf of", () => {
    const out = render();
    assert.ok(out.includes("Audit log for Northwind, 2026-11-14 to 2026-11-20. 20 events shown."));
    assert.match(out, /<time[^>]*datetime="2026-11-20T14:52:10Z"[^>]*title="Nov 20, 2026, 2:52:10 PM UTC"/i);
    for (const word of ["Approved", "Deleted", "Sign-in failed", "Permission changed", "Denied", "Ran", "Updated", "Created", "Signed in"]) {
      assert.ok(out.includes(`>${word}<`), word);
    }
    assert.ok(out.includes("Agent, on behalf of Priya Shah"));
    assert.ok(out.includes("Actions for Dana Whit, Approved, 14:52"));
    assert.ok(out.includes(">14:52<"), "the clock label shows as given");
    for (const header of ["Time", "Actor", "Action", "Resource", "Details", "IP / source"]) assert.ok(out.includes(`>${header}<`), header);
  });

  test("actor and resource cells: name only, no type lines, — for no resource", () => {
    const out = render();
    assert.ok(!out.includes(">Person<"));
    assert.ok(!out.includes(">Agent<"));
    for (const type of ["Customer", "Invoice", "Plan", "Setting"]) assert.ok(!out.includes(`>${type}<`), type);
    assert.ok(out.includes(">—<") && out.includes(">No resource<"));
  });

  test("Load more only with hasMore and onLoadMore", () => {
    assert.ok(!render().includes(">Load more<"));
    assert.ok(render({ hasMore: true, onLoadMore: () => undefined }).includes(">Load more<"));
  });

  test("agents only and filtered empty", () => {
    const agents = render({ filters: { ...ALL, actorKind: "agents" } });
    assert.ok(agents.includes("6 events shown"));
    assert.ok(!agents.includes("Sign-in failed"));
    const none = render({ filters: { ...ALL, actorKind: "system", action: "deleted" } });
    assert.ok(none.includes("No events match"));
    assert.ok(none.includes(">Clear filters<"));
  });

  test("loading keeps the title, drops the counts and sets aria-busy", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(out.includes(">Audit log<"));
    assert.ok(!out.includes("All 20"));
  });

  test("empty: no events yet, no Export", () => {
    for (const out of [render({ empty: true }), render({ events: [] })]) {
      assert.ok(out.includes("No events yet"));
      assert.ok(!out.includes(">Export CSV<"));
    }
  });

  test("sample: the cases the log is for", () => {
    const events = SAMPLE.SAMPLE_AUDIT_EVENTS;
    assert.equal(events.length, 20);
    assert.ok(events.some((event) => event.action === "approved" && event.run));
    assert.ok(events.some((event) => event.action === "permission-changed" && event.changes));
    assert.ok(events.some((event) => event.action === "deleted" && event.resource?.type === "invoice" && event.actor.onBehalfOf));
    assert.ok(events.some((event) => event.action === "signed-in" && event.outcome === "failed"));
    assert.ok(events.some((event) => event.action === "approved" && event.resource?.type === "plan"));
    assert.ok(events.every((event) => !Number.isNaN(Date.parse(event.at))));
    assert.deepEqual([...new Set(events.map((event) => event.day))], ["Today · Friday 20 November", "Yesterday · Thursday 19 November", "Wednesday 18 November"]);
    assert.ok(events.every((event) => /^\d\d:\d\d$/.test(event.when)), "when is a clock label");
  });
});
