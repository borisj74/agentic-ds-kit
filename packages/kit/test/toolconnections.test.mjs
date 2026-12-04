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
  test("a Card named Tools and connections, one row per connection, every status in words", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /<article[^>]*aria-label="Tools and connections"/);
    assert.match(html, /<h3[^>]*>Tools and connections<\/h3>/);
    assert.match(html, /<ul[^>]*aria-label="Tools and connections"/);
    for (const word of ["Connected", "Testing…", "Error", "Disconnected"]) assert.ok(html.includes(word), word);
    assert.match(html, /ana@example\.com · Checked 2m ago/);
  });

  test("one action per connection: Test, or Reconnect when broken; testing is busy", () => {
    const html = render(h(ToolConnections, props()));
    assert.equal((html.match(/>Test</g) ?? []).length, 2);
    assert.equal((html.match(/>Reconnect</g) ?? []).length, 2);
    assert.equal((html.match(/aria-busy="true"/g) ?? []).length, 1);
  });

  test("each tool is a radio group named by connection and tool, with Off / Ask / Allow", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /role="radiogroup"[^>]*aria-label="Gmail Send email"|aria-label="Gmail Send email"[^>]*role="radiogroup"/);
    assert.equal((html.match(/role="radiogroup"/g) ?? []).length, 5);
    for (const word of [">Off<", ">Ask<", ">Allow<"]) assert.ok(html.includes(word), word);
  });

  test("broken connections lock their tools and point them at the visible reason", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /Token expired/);
    const reasonId = html.match(/id="([^"]+-reason)"[^>]*>Token expired/)?.[1];
    assert.ok(reasonId, "the reason has an id");
    assert.match(html, new RegExp(`aria-describedby="${reasonId}"`));
    assert.match(html, /aria-label="Slack Post message"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*aria-label="Slack Post message"/);
    assert.match(html, /aria-label="Gmail Send email"(?![^>]*aria-disabled="true")/);
  });

  test("tools open by default behind a toggle named by count and described by the connection", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /aria-expanded="true"/);
    assert.match(html, />2 tools</);
    assert.match(html, />1 tool</);
    assert.match(html, /role="region"[^>]*aria-label="Gmail 2 tools"/);
  });

  test("Disconnect only with onDisconnect, and never on a disconnected connection", () => {
    const bare = render(h(ToolConnections, props()));
    assert.doesNotMatch(bare, />Disconnect</);
    const html = render(h(ToolConnections, props({ onDisconnect: noop })));
    assert.equal((html.match(/>Disconnect</g) ?? []).length, 3);
  });

  test("the live region starts empty and nothing moves on first load", () => {
    const html = render(h(ToolConnections, props()));
    assert.match(html, /<p[^>]*aria-live="polite"[^>]*><\/p>/);
    assert.doesNotMatch(html, /data-changed|data-passed|data-risen/);
  });

  test("labels come from KitLabelsProvider", () => {
    const html = render(
      h(KitLabelsProvider, { labels: { toolConnections: "Werkzeuge", test: "Prüfen" } }, h(ToolConnections, props())),
    );
    assert.match(html, /aria-label="Werkzeuge"/);
    assert.match(html, />Prüfen</);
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
    const pass = logic.diffConnections([conn("testing")], [conn("connected")], new Map([["c", "test"]]), L());
    assert.equal(pass.notice, "Slack: test passed");
    assert.ok(pass.passed.has("c"));
    const fail = logic.diffConnections([conn("testing")], [conn("error", "ask", { error: "Token expired" })], new Map(), L());
    assert.equal(fail.notice, "Slack: test failed. Token expired");
  });

  test("broken to connected, or through testing after Reconnect, reads reconnected", () => {
    const direct = logic.diffConnections([conn("error")], [conn("connected")], new Map(), L());
    assert.equal(direct.notice, "Slack: reconnected");
    assert.ok(direct.reconnected.has("c"));
    const via = logic.diffConnections([conn("testing")], [conn("connected")], new Map([["c", "reconnect"]]), L());
    assert.equal(via.notice, "Slack: reconnected");
    assert.equal(via.passed.size, 0);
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
    assert.equal(l.toolCount(1), "1 tool");
    assert.equal(l.toolCount(3), "3 tools");
    assert.equal(l.testPassed("Gmail"), "Gmail: test passed");
    assert.equal(l.testFailed("Slack"), "Slack: test failed");
    assert.equal(l.reconnected("Slack"), "Slack: reconnected");
    assert.equal(l.permissionChanged("Gmail Send email", "Allow"), "Gmail Send email: Allow");
    for (const key of ["test", "testing", "reconnect", "disconnect", "connected", "disconnected", "permissionOff", "permissionAllow"]) {
      assert.equal(typeof l[key], "string", key);
    }
  });

  test("status and permission are closed enums; callbacks are named", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/toolconnections.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.props.status.values, ["connected", "testing", "error", "disconnected"]);
    assert.deepEqual(contract.props.permission.values, ["off", "ask", "allow"]);
    for (const prop of ["connections", "onPermissionChange", "onTest", "onReconnect", "onDisconnect", "title"]) assert.ok(contract.props[prop], prop);
    assert.equal(Object.keys(contract.props).length, 8);
  });
});
