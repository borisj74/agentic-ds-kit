/**
 * ToolConnections: rows, status words, the one action per connection, permission groups, locked
 * tools and their reason, labels, the diff logic and the contract.
 * Server-rendered against the built kit (dist), so the first render is what these check.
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
let ToolConnections;
let logic;
let DEFAULT_KIT_LABELS;
let KitLabelsProvider;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ ToolConnections } = await import("../dist/ui/ToolConnections/ToolConnections.js"));
  logic = await import("../dist/ui/ToolConnections/toolConnections.logic.js");
  ({ DEFAULT_KIT_LABELS, KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

const CONNECTIONS = [
  {
    id: "gmail",
    name: "Gmail",
    account: "ana@example.com",
    status: "connected",
    lastChecked: "Checked 2m ago",
    tools: [
      { id: "read", name: "Read email", description: "Search and read messages", permission: "allow" },
      { id: "send", name: "Send email", description: "Send from your address", permission: "ask" },
    ],
  },
  { id: "cal", name: "Calendar", status: "testing", tools: [{ id: "events", name: "Create events", permission: "off" }] },
  {
    id: "slack",
    name: "Slack",
    account: "acme.slack.com",
    status: "error",
    error: "Token expired",
    tools: [{ id: "post", name: "Post message", permission: "ask" }],
  },
  { id: "drive", name: "Drive", status: "disconnected", tools: [{ id: "files", name: "Read files", permission: "allow" }] },
];
const noop = () => {};
const props = (extra = {}) => ({ connections: CONNECTIONS, onPermissionChange: noop, onTest: noop, onReconnect: noop, ...extra });

describe("ToolConnections", () => {
  test("a Card named Tools and connections: one flat list, one row per tool, status words as hidden text", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /<article[^>]*aria-label="Tools and connections"/);
    assert.match(html, /<h3[^>]*>Tools and connections<\/h3>/);
    assert.match(html, /<ul[^>]*aria-label="Tools and connections"/);
    assert.equal((html.match(/<li[^>]*data-permission=/g) ?? []).length, 5, "one row per tool");
    for (const word of ["Connected", "Error", "Disconnected"]) {
      assert.match(html, new RegExp(`<span class="[^"]*srOnly[^"]*">${word}</span>`), word);
    }
  });

  test("a connection with several tools gets a quiet label above its rows; one tool is one row named by the connection", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /Gmail · ana@example\.com/);
    assert.match(html, /<ul[^>]*aria-labelledby="[^"]+-gmail-label"/);
    assert.match(html, />Read email</);
    assert.match(html, />Calendar</, "a single-tool row carries the connection name");
    assert.doesNotMatch(html, />Create events</);
  });

  test("a single-tool broken row: error note replaces the detail and Reconnect replaces the switch", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /Token expired/);
    assert.equal((html.match(/>Reconnect</g) ?? []).length, 2, "Slack and Drive");
    assert.doesNotMatch(html, /aria-label="Slack permission"/, "no switch on a broken single-tool row");
    assert.doesNotMatch(html, />acme\.slack\.com</, "the note takes the detail's place");
  });

  test("a broken group locks its switches and points them at the visible note", () => {
    const broken = [{ ...CONNECTIONS[0], status: "error", error: "Token expired" }];
    const html = render(h(ToolConnections, props({ connections: broken })));
    const noteId = html.match(/id="([^"]+-note)"[^>]*>Token expired/)?.[1];
    assert.ok(noteId, "the note has an id");
    assert.equal((html.match(new RegExp(`aria-describedby="${noteId}"`, "g")) ?? []).length, 2);
    assert.equal((html.match(/role="radiogroup"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*role="radiogroup"/g) ?? []).length, 2);
    assert.equal((html.match(/>Reconnect</g) ?? []).length, 1, "one Reconnect, on the label line");
  });

  test("each tool is a radio group named \"<name> permission\", with Off / Ask / Allow; no solid primary", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /aria-label="Gmail Send email permission"/);
    assert.equal((html.match(/role="radiogroup"/g) ?? []).length, 3);
    for (const word of [">Off<", ">Ask<", ">Allow<"]) assert.ok(html.includes(word), word);
  });

  test("off has no dot; the testing ring is the kit Spinner hidden from assistive tech", () => {
    const html = render(h(ToolConnections, props()));
    const calendar = html.match(/<li[^>]*data-status="testing"[^>]*>[\s\S]*?<\/li>/)?.[0] ?? "";
    assert.match(calendar, /data-permission="off"/);
    assert.doesNotMatch(calendar, /srOnly/, "a tool set to off has no dot or status word");
    const testing = render(h(ToolConnections, props({ connections: [{ ...CONNECTIONS[1], tools: [{ id: "e", name: "Events", permission: "ask" }] }] })));
    assert.match(testing, /role="status"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*role="status"/);
    assert.match(testing, /<span class="[^"]*srOnly[^"]*">Testing…<\/span>/);
  });

  test("logo shows on a neutral tile, decorative; without it, icon, then initials", () => {
    const logo = h("svg", { "data-logo": "x" });
    const html = render(h(ToolConnections, props({ connections: [{ ...CONNECTIONS[1], logo }] })));
    assert.match(html, /<span class="[^"]*" aria-hidden="true"><svg data-logo="x"/);
    const icon = render(h(ToolConnections, props({ connections: [{ ...CONNECTIONS[1], icon: "https://example.com/c.png" }] })));
    assert.match(icon, /<img[^>]*src="https:\/\/example\.com\/c\.png"[^>]*alt=""/);
  });

  test("Disconnect sits in a row menu only with onDisconnect", () => {
    const bare = render(h(ToolConnections, props()));
    assert.doesNotMatch(bare, /More actions/);
    const html = render(h(ToolConnections, props({ onDisconnect: noop })));
    assert.match(html, /aria-label="Gmail More actions"/);
    assert.doesNotMatch(html, /aria-label="Drive More actions"/, "not on a disconnected connection");
  });

  test("the live region starts empty and nothing moves on first load", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /<p[^>]*aria-live="polite"[^>]*><\/p>/);
    assert.doesNotMatch(html, /data-changed|data-risen|data-arrived/);
  });

  test("Test all in the header; no footer line until a run; busy and counted while testing", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /<header[\s\S]*>Test all<[\s\S]*<\/header>/);
    assert.doesNotMatch(html, /healthy|Testing \d/);
    const running = render(h(ToolConnections, props({ testing: true })));
    assert.match(running, /aria-busy="true"[^>]*>[\s\S]*?Testing…/);
    assert.match(running, /Testing \d connection/);
  });

  test("Connect a tool shows only with available tools and onConnect", () => {
    const available = [{ id: "drive", name: "Google Drive" }];
    assert.doesNotMatch(render(h(ToolConnections, props({ available }))), /Connect a tool/);
    assert.doesNotMatch(render(h(ToolConnections, props({ available: [], onConnect: noop }))), /Connect a tool/);
    assert.match(render(h(ToolConnections, props({ available, onConnect: noop }))), />Connect a tool</);
  });

  test("labels come from KitLabelsProvider", () => {
    const html = render(
      h(KitLabelsProvider, { labels: { toolConnections: "Werkzeuge", reconnect: "Neu verbinden" } }, h(ToolConnections, props())),
    );
    assert.match(html, /aria-label="Werkzeuge"/);
    assert.match(html, />Neu verbinden</);
  });
});

describe("toolConnections.logic", () => {
  const L = () => DEFAULT_KIT_LABELS;
  const conn = (status, permission = "ask", extra = {}) => ({ id: "c", name: "Slack", status, tools: [{ id: "t", name: "Post", permission }], ...extra });

  test("a first load or a new connection is silent", () => {
    const diff = logic.diffConnections([], [conn("connected")], new Map(), L());
    assert.equal(diff.notice, "");
    assert.equal(diff.passed.size + diff.reconnected.size + diff.changedTools.size, 0);
  });

  test("testing to connected passes; testing to error fails with the reason", () => {
    const pass = logic.diffConnections([conn("testing")], [conn("connected")], new Map([["c", "connected"]]), L());
    assert.equal(pass.notice, "Slack: test passed");
    assert.ok(pass.passed.has("c"));
    const fail = logic.diffConnections([conn("testing")], [conn("error", "ask", { error: "Token expired" })], new Map(), L());
    assert.equal(fail.notice, "Slack: test failed. Token expired");
  });

  test("broken to connected, or through testing from a broken status, reads reconnected", () => {
    const direct = logic.diffConnections([conn("error")], [conn("connected")], new Map(), L());
    assert.equal(direct.notice, "Slack: reconnected");
    assert.ok(direct.reconnected.has("c"));
    const via = logic.diffConnections([conn("testing")], [conn("connected")], new Map([["c", "error"]]), L());
    assert.equal(via.notice, "Slack: reconnected");
    assert.equal(via.passed.size, 0);
  });

  test("testing that started from a broken status is a reconnect; settling keeps that start", () => {
    const settled = logic.settleStatuses(new Map(), [conn("error")]);
    const next = logic.settleStatuses(settled, [conn("testing")]);
    assert.equal(next.get("c"), "error");
    assert.ok(logic.isReconnecting(conn("testing"), next));
    assert.ok(!logic.isReconnecting(conn("testing"), logic.settleStatuses(new Map(), [conn("connected")])));
  });

  test("other status changes are not announced", () => {
    assert.equal(logic.diffConnections([conn("connected")], [conn("testing")], new Map(), L()).notice, "");
    assert.equal(logic.diffConnections([conn("connected")], [conn("disconnected")], new Map(), L()).notice, "");
  });

  test("a permission change is announced with the tool's group name and marked", () => {
    const diff = logic.diffConnections([conn("connected", "ask")], [conn("connected", "allow")], new Map(), L());
    assert.equal(diff.notice, "Slack Post: Allow");
    assert.ok(diff.changedTools.has(logic.toolKey("c", "t")));
  });

  test("footerCounts counts from the statuses and leaves out connections with every tool off", () => {
    const counts = logic.footerCounts(CONNECTIONS);
    assert.deepEqual(counts, { ok: 1, total: 3, testing: 0 });
    assert.equal(logic.permissionHint(L(), "off"), "Agent can't use it");
    assert.equal(logic.permissionHint(L(), "allow"), "Agent uses it freely");
  });

  test("words: Ask reuses modeAsk, error reuses danger", () => {
    assert.equal(logic.permissionWord(L(), "ask"), DEFAULT_KIT_LABELS.modeAsk);
    assert.equal(logic.statusWord(L(), "error"), DEFAULT_KIT_LABELS.danger);
    assert.deepEqual([...logic.PERMISSIONS], ["off", "ask", "allow"]);
  });
});

describe("KitLabels and contract", () => {
  test("the new keys have English defaults", () => {
    const l = DEFAULT_KIT_LABELS;
    assert.equal(l.toolConnections, "Tools and connections");
    assert.equal(l.testPassed("Gmail"), "Gmail: test passed");
    assert.equal(l.testFailed("Slack"), "Slack: test failed");
    assert.equal(l.reconnected("Slack"), "Slack: reconnected");
    assert.equal(l.permissionChanged("Gmail Send email", "Allow"), "Gmail Send email: Allow");
    assert.equal(l.testingCount(4), "Testing 4 connections");
    assert.equal(l.testingCount(1), "Testing 1 connection");
    assert.equal(l.healthyCount(4, 4), "4 of 4 healthy");
    assert.equal(l.permissionGroup("Slack"), "Slack permission");
    assert.equal(l.permissionOffHint, "Agent can't use it");
    assert.equal(l.permissionAskHint, "Agent asks first");
    assert.equal(l.permissionAllowHint, "Agent uses it freely");
    for (const key of ["testAll", "connectTool", "justConnected", "testing", "reconnect", "disconnect", "connected", "disconnected", "permissionOff", "permissionAllow"]) {
      assert.equal(typeof l[key], "string", key);
    }
  });

  test("status and permission are closed enums; callbacks are named", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/toolconnections.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.props.status.values, ["connected", "testing", "error", "disconnected"]);
    assert.deepEqual(contract.props.permission.values, ["off", "ask", "allow"]);
    for (const prop of ["connections", "logo", "onPermissionChange", "onTest", "onReconnect", "onDisconnect", "title"]) assert.ok(contract.props[prop], prop);
    assert.equal(Object.keys(contract.props).length, 12);
    assert.ok(contract.doNot.some((line) => /brand logos/.test(line)));
  });
});
