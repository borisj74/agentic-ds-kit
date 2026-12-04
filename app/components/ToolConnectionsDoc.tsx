"use client";

import { useEffect, useRef, useState } from "react";
import { ToolConnections, type ToolConnection, type ToolPermission } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

const noop = () => {};

const TEST_MS = 1200;

// Example providers and accounts.
const START: ToolConnection[] = [
  {
    id: "gmail",
    name: "Gmail",
    account: "ana@example.com",
    status: "connected",
    lastChecked: "Checked 2m ago",
    tools: [
      { id: "read", name: "Read email", description: "Search and read messages in the inbox", permission: "allow" },
      { id: "send", name: "Send email", description: "Send messages from this address", permission: "ask" },
    ],
  },
  {
    id: "calendar",
    name: "Calendar",
    account: "ana@example.com",
    status: "connected",
    lastChecked: "Checked 1h ago",
    tools: [
      { id: "events", name: "Read events", description: "See free and busy times", permission: "allow" },
      { id: "create", name: "Create events", description: "Add meetings and invite people", permission: "off" },
    ],
  },
  {
    id: "slack",
    name: "Slack",
    account: "acme.slack.com",
    status: "connected",
    lastChecked: "Checked 3h ago",
    tools: [
      { id: "search", name: "Search messages", description: "Find threads in public channels", permission: "allow" },
      { id: "post", name: "Post message", description: "Reply in threads it was asked about", permission: "ask" },
    ],
  },
];

const BROKEN: ToolConnection[] = [
  { ...START[0] },
  {
    ...START[2],
    status: "error",
    error: "Slack turned down the token. Sign in again to restore access.",
    lastChecked: "Checked just now",
  },
  {
    id: "notion",
    name: "Notion",
    status: "disconnected",
    error: "Access was removed in Notion.",
    tools: [{ id: "pages", name: "Read pages", description: "Search the team wiki", permission: "allow" }],
  },
];

type Patch = (connection: ToolConnection) => ToolConnection;

/**
 * The play-through: Send email goes from Ask to Allow, Calendar passes its test, Slack fails its
 * test, then Slack reconnects. Each step waits for the one before; Replay starts over.
 */
function usePlayThrough() {
  const [connections, setConnections] = useState(START);
  const [run, setRun] = useState(0);
  // Slack stays broken until it is reconnected, so a test fails until then.
  const slackFixed = useRef(false);
  const timers = useRef<number[]>([]);

  function patch(id: string, change: Patch) {
    setConnections((list) => list.map((connection) => (connection.id === id ? change(connection) : connection)));
  }
  function later(ms: number, step: () => void) {
    timers.current.push(window.setTimeout(step, ms));
  }

  function setPermission(connectionId: string, toolId: string, permission: ToolPermission) {
    patch(connectionId, (c) => ({ ...c, tools: c.tools.map((tool) => (tool.id === toolId ? { ...tool, permission } : tool)) }));
  }
  function test(id: string) {
    patch(id, (c) => ({ ...c, status: "testing" }));
    later(TEST_MS, () =>
      patch(id, (c) =>
        id === "slack" && !slackFixed.current
          ? { ...c, status: "error", error: "Slack turned down the token. Sign in again to restore access.", lastChecked: "Checked just now" }
          : { ...c, status: "connected", error: undefined, lastChecked: "Checked just now" },
      ),
    );
  }
  function reconnect(id: string) {
    if (id === "slack") slackFixed.current = true;
    patch(id, (c) => ({ ...c, status: "connected", error: undefined, lastChecked: "Checked just now" }));
  }

  useEffect(() => {
    const list = timers.current;
    slackFixed.current = false;
    const script: [number, () => void][] = [
      [1200, () => setPermission("gmail", "send", "allow")],
      [2400, () => test("calendar")],
      [5000, () => test("slack")],
      [8400, () => reconnect("slack")],
    ];
    let at = 0;
    for (const [wait, step] of script) {
      at += wait;
      list.push(window.setTimeout(step, at));
    }
    return () => {
      for (const timer of list) window.clearTimeout(timer);
      list.length = 0;
    };
    // patch, test and reconnect only call setState; the script reruns on Replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  return {
    connections,
    run,
    setPermission,
    test,
    reconnect,
    replay: () => {
      setConnections(START);
      setRun((n) => n + 1);
    },
  };
}

export function ToolConnectionsDoc() {
  const demo = usePlayThrough();
  return (
    <AgentDocFrame
      id="toolconnections"
      name="ToolConnections"
      lede="The agent's tools and connections in one list. Set each tool to Off, Ask or Allow, and check each connection."
      summary="Each connection shows its account, its health as an icon and a word, and one action: Test, or Reconnect when it is broken. Its tools list under it, each with an Off / Ask / Allow control. A broken connection dims and locks its tools and says why, in text the controls point to."
      preview={
        <div key={demo.run} className={agentDoc.stack}>
          <ToolConnections
            connections={demo.connections}
            onPermissionChange={demo.setPermission}
            onTest={demo.test}
            onReconnect={demo.reconnect}
            onDisconnect={noop}
          />
        </div>
      }
      actions={[{ label: "Replay", icon: "Play", onClick: demo.replay }]}
      usage="Pass every connection with its status (connected, testing, error or disconnected) and each tool's permission (off, ask or allow). The component tests, reconnects and stores nothing: onTest sets the connection to testing, then connected, or error with a plain-words reason; onReconnect brings it back; onPermissionChange applies at once. Test and Reconnect are outline neutral and Disconnect is outline danger at the end of the open tools, so the page keeps its one solid primary. Only live changes move: Testing… shimmers, a passing check draws, a changed permission glows its row once, and a reconnected connection's tools rise back in. One polite live region says only test results, reconnects and permission changes. Translate the words with KitLabelsProvider (toolConnections, test, testing, reconnect, disconnect, connected, disconnected, permissionOff, permissionAllow, toolCount, testPassed, testFailed, reconnected, permissionChanged; Ask uses modeAsk and Error uses danger)."
      code={`<ToolConnections
  connections={connections}
  onPermissionChange={setPermission}
  onTest={test}
  onReconnect={reconnect}
  onDisconnect={disconnect}
/>`}
      variants={[
        {
          title: "Broken connections",
          about: "Error and disconnected swap Test for Reconnect. Their tools dim and lock, described by the reason under the account.",
          code: `<ToolConnections connections={broken} onPermissionChange={setPermission} onTest={test} onReconnect={reconnect} />`,
          render: <ToolConnections connections={BROKEN} onPermissionChange={noop} onTest={noop} onReconnect={noop} />,
        },
        {
          title: "Testing",
          about: "Testing… shimmers and the Test button is busy; the tools stay usable.",
          code: `<ToolConnections connections={[{ ...gmail, status: "testing" }]} onPermissionChange={setPermission} onTest={test} onReconnect={reconnect} />`,
          render: <ToolConnections connections={[{ ...START[0], status: "testing" }]} onPermissionChange={noop} onTest={noop} onReconnect={noop} />,
        },
      ]}
    />
  );
}
