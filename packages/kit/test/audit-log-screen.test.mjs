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

  test("events group by day: one colgroup header per day with its count", () => {
    const out = render();
    const heads = [...out.matchAll(/<th scope="colgroup"[^>]*>(.*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    assert.deepEqual(heads, ["Today · Friday 20 November, 14 events", "Yesterday · Thursday 19 November, 4 events", "Wednesday 18 November, 2 events"]);
  });

  test("a failed sign-in row is tinted danger and still says Sign-in failed", () => {
    const out = render();
    const rows = [...out.matchAll(/<tr[^>]*data-row-tone="danger"[^>]*>(.*?)<\/tr>/g)];
    assert.ok(rows.length >= 1);
    assert.ok(rows.every((m) => m[1].includes(">Sign-in failed<") || m[1].includes("failed<")));
  });

  test("an event opens in place: Time button expanded and pointing at the detail under its row, no dialog", () => {
    const closed = render();
    assert.ok(!closed.includes('aria-expanded="true"'));
    assert.ok(!closed.includes(">Open resource<"));
    const out = render({ selectedId: "evt_8f2217" });
    const button = out.match(/<button[^>]*aria-expanded="true"[^>]*>/)?.[0];
    assert.ok(button, "the Time button is expanded");
    const id = button.match(/aria-controls="([^"]+)"/)?.[1];
    assert.ok(id && out.includes(`id="${id}"`), "aria-controls points at the open detail");
    assert.ok(out.indexOf(">11:47<") < out.indexOf(`id="${id}"`), "the detail sits under its row");
    for (const text of [">What changed<", ">Request<", ">Copy event ID<", ">Open resource<", ">Field<", ">Before<", ">After<"]) assert.ok(out.includes(text), text);
    assert.equal((out.match(/aria-expanded="true"/g) ?? []).length, 1, "one event open");
    assert.ok(!out.includes('role="dialog"'), "no Drawer");
  });

  test("contract: detail-open page state, no drawer-open", async () => {
    const { readFileSync } = await import("node:fs");
    const contract = JSON.parse(readFileSync(new URL("../contracts/screens/audit-log.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.states.page, ["default", "loading", "empty", "detail-open", "agents-only", "filtered-empty"]);
  });

  test("a filter switch mounts each row's action Badge at rest: no crossfade from another event's Badge", async (t) => {
    let JSDOM;
    try {
      ({ JSDOM } = await import("jsdom"));
    } catch {
      t.skip("jsdom is not installed");
      return;
    }
    const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
    const { window } = dom;
    for (const [k, v] of Object.entries({ window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, Node: window.Node, getComputedStyle: window.getComputedStyle.bind(window) })) {
      Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
    }
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const show = (actorKind) => React.act(async () => root.render(React.createElement(AuditLogScreen, { filters: { ...ALL, actorKind } })));
    /* Each body row's Action cell: the Badge's first child is its icon when at rest, a wrapper while it crossfades. */
    const badges = () =>
      [...container.querySelectorAll("tbody tr")]
        .map((tr) => tr.querySelectorAll("td")[2]?.firstElementChild)
        .filter(Boolean);
    await show("all");
    const first = badges().map((badge) => badge.outerHTML);
    for (const kind of ["people", "agents", "system", "all", "agents", "all"]) {
      await show(kind);
      for (const badge of badges()) assert.equal(badge.firstElementChild?.tagName.toLowerCase(), "svg", `${kind}: ${badge.textContent} is at rest`);
    }
    assert.deepEqual(badges().map((badge) => badge.outerHTML), first, "back on All, every Badge matches first load");
    await React.act(async () => root.unmount());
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
