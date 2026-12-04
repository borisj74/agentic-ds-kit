"use client";

import { useEffect, useRef, useState } from "react";
import { ToolConnections, type AvailableTool, type ToolConnection, type ToolPermission } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";
import { FigmaLogo, GitHubLogo, GoogleDriveLogo, LinearLogo, NotionLogo, SlackLogo } from "./logos";

const noop = () => {};

const TEST_MS = 1400;
const TOKEN_EXPIRED = "Token expired";

// Example tools, each with its SVGL logo (app/components/logos).
const START: ToolConnection[] = [
  { id: "github", name: "GitHub", logo: <GitHubLogo />, status: "connected", tools: [{ id: "repos", name: "Repositories", description: "Read code and open pull requests", permission: "allow" }] },
  { id: "slack", name: "Slack", logo: <SlackLogo />, status: "connected", tools: [{ id: "post", name: "Post messages", description: "Reply in threads it is asked about", permission: "ask" }] },
  { id: "figma", name: "Figma", logo: <FigmaLogo />, status: "connected", tools: [{ id: "files", name: "Files", description: "Read design files and comments", permission: "allow" }] },
  { id: "linear", name: "Linear", logo: <LinearLogo />, status: "connected", tools: [{ id: "issues", name: "Issues", description: "Create and update issues", permission: "ask" }] },
  { id: "notion", name: "Notion", logo: <NotionLogo />, status: "connected", tools: [{ id: "pages", name: "Pages", description: "Search the team wiki", permission: "off" }] },
];

// Tools you can add from Connect a tool. Picking one adds it as a connected row.
const AVAILABLE: AvailableTool[] = [
  { id: "drive", name: "Google Drive", logo: <GoogleDriveLogo />, description: "Open docs and sheets" },
];

const BROKEN: ToolConnection[] = [
  START[0],
  { ...START[1], status: "error", error: TOKEN_EXPIRED },
  {
    id: "drive",
    name: "Google Drive",
    logo: <GoogleDriveLogo />,
    account: "ana@example.com",
    status: "disconnected",
    error: "Access was removed in Google Drive.",
    tools: [
      { id: "read", name: "Read files", description: "Open docs and sheets", permission: "allow" },
      { id: "write", name: "Edit files", description: "Change docs it was asked to", permission: "ask" },
    ],
  },
];

type Patch = (connection: ToolConnection) => ToolConnection;

/**
 * The play-through: Linear goes from Ask to Allow, Test all runs and Slack's check fails with
 * "Token expired", then Reconnect brings it back and the footer ends at "4 of 4 healthy" (Notion is
 * off, so it isn't counted). Replay starts over.
 */
function usePlayThrough() {
  const [connections, setConnections] = useState(START);
  const [testing, setTesting] = useState(false);
  const [available, setAvailable] = useState(AVAILABLE);
  const [run, setRun] = useState(0);
  // Slack stays broken until it is reconnected, so a check fails until then.
  const slackFixed = useRef(false);
  const timers = useRef<number[]>([]);
  const connectionsRef = useRef(connections);
  useEffect(() => {
    connectionsRef.current = connections;
  }, [connections]);

  function patch(id: string, change: Patch) {
    setConnections((list) => list.map((connection) => (connection.id === id ? change(connection) : connection)));
  }
  function later(ms: number, step: () => void) {
    timers.current.push(window.setTimeout(step, ms));
  }

  function setPermission(connectionId: string, toolId: string, permission: ToolPermission) {
    patch(connectionId, (c) => ({ ...c, tools: c.tools.map((tool) => (tool.id === toolId ? { ...tool, permission } : tool)) }));
  }
  function settle(id: string) {
    patch(id, (c) =>
      id === "slack" && !slackFixed.current ? { ...c, status: "error", error: TOKEN_EXPIRED } : { ...c, status: "connected", error: undefined },
    );
  }
  // No id: Test all. Each check settles a beat after the one before; the run ends with the last.
  function test(id?: string) {
    if (id) {
      patch(id, (c) => ({ ...c, status: "testing" }));
      later(TEST_MS, () => settle(id));
      return;
    }
    const ids = connectionsRef.current.map((c) => c.id);
    setTesting(true);
    setConnections((list) => list.map((c) => ({ ...c, status: "testing" })));
    ids.forEach((each, index) => later(TEST_MS + index * 200, () => settle(each)));
    later(TEST_MS + ids.length * 200, () => setTesting(false));
  }
  function connect(id: string) {
    const tool = AVAILABLE.find((each) => each.id === id);
    if (!tool) return;
    setAvailable((list) => list.filter((each) => each.id !== id));
    setConnections((list) => [
      ...list,
      { id, name: tool.name, logo: tool.logo, status: "connected", tools: [{ id: "read", name: "Read files", description: tool.description, permission: "ask" }] },
    ]);
  }
  function reconnect(id: string) {
    if (id === "slack") slackFixed.current = true;
    patch(id, (c) => ({ ...c, status: "testing" }));
    later(TEST_MS, () => patch(id, (c) => ({ ...c, status: "connected", error: undefined })));
  }

  useEffect(() => {
    const list = timers.current;
    slackFixed.current = false;
    const script: [number, () => void][] = [
      [1200, () => setPermission("linear", "issues", "allow")],
      [1400, () => test()],
      [3400, () => reconnect("slack")],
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
    testing,
    available,
    run,
    setPermission,
    test,
    reconnect,
    connect,
    replay: () => {
      setConnections(START);
      setTesting(false);
      setAvailable(AVAILABLE);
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
      lede="The agent's tools in one flat list. Set each to Off, Ask or Allow, and fix the ones that break."
      summary="Each row has the app's logo, its name with a small status dot, one muted line on what it does, and an Off / Ask / Allow switch with a hint on each option. Test all checks every connection and the footer counts the healthy ones. When a connection breaks, its line turns into the error and Reconnect takes the switch's place."
      preview={
        <div key={demo.run} className={agentDoc.stack}>
          <ToolConnections
            connections={demo.connections}
            testing={demo.testing}
            onPermissionChange={demo.setPermission}
            onTest={demo.test}
            onReconnect={demo.reconnect}
            available={demo.available}
            onConnect={demo.connect}
          />
        </div>
      }
      actions={[{ label: "Replay", icon: "Play", onClick: demo.replay }]}
      usage="Pass every connection with its status (connected, testing, error or disconnected) and each tool's permission (off, ask or allow). Pass logo with your own inline SVG; the kit bundles no brand logos, so without one the row falls back to icon, then initials. The component tests, reconnects and stores nothing. Test all calls onTest() with no id: set every connection to testing and pass testing while the run lasts, then each status. The footer shows Testing 4 connections, then 4 of 4 healthy (connections with every tool off are left out). onReconnect sets the connection to testing (Reconnect spins), then connected; onPermissionChange applies at once. Pass available and onConnect for a Connect a tool menu. A tool set to Off has no dot and dims. A connection with several tools gets a quiet label above its rows, with the error and Reconnect on it when it breaks. Only live changes move: the dot crossfades, a changed permission glows its row once, the error fades in, the switch rises back in after a reconnect, the footer glides open, and a just-connected row opens and rises in. One polite live region says only test results, reconnects and permission changes."
      code={`<ToolConnections
  connections={connections}
  testing={testingAll}
  onPermissionChange={setPermission}
  onTest={test}
  onReconnect={reconnect}
  available={available}
  onConnect={connect}
/>`}
      variants={[
        {
          title: "Broken connections",
          about: "Slack's error replaces its line and Reconnect takes the switch's place. Google Drive has two tools, so its label carries the error and Reconnect and its switches lock.",
          code: `<ToolConnections connections={broken} onPermissionChange={setPermission} onTest={test} onReconnect={reconnect} />`,
          render: <ToolConnections connections={BROKEN} onPermissionChange={noop} onTest={noop} onReconnect={noop} />,
        },
        {
          title: "Testing",
          about: "The dot turns into a small spinner while a connection is checked; the switch stays usable.",
          code: `<ToolConnections connections={[{ ...github, status: "testing" }]} onPermissionChange={setPermission} onTest={test} onReconnect={reconnect} />`,
          render: <ToolConnections connections={[{ ...START[0], status: "testing" }]} onPermissionChange={noop} onTest={noop} onReconnect={noop} />,
        },
      ]}
    />
  );
}
