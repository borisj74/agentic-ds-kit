"use client";

import { RunHandoffsScreen, type RunHandoff, type RunHandoffsRun } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";

/** Live: the tester reruns the suite; the gate, publish and deploy are still planned. */
const LIVE_RUN: RunHandoffsRun = {
  title: "Ship the billing fix",
  status: "running",
  tasks: [
    { id: "start", agentId: "you", title: "Run start", kind: "start", status: "done", next: ["split"] },
    { id: "split", agentId: "planner", title: "Split into tasks", status: "done", duration: "14s", next: ["trace", "draft"] },
    { id: "trace", agentId: "researcher", title: "Trace the rounding bug", status: "done", duration: "1m 14s", next: ["fix"] },
    { id: "draft", agentId: "writer", title: "Draft the changelog", status: "done", duration: "48s", next: ["gate"] },
    { id: "fix", agentId: "coder", title: "Fix invoice rounding", status: "done", duration: "1m 22s", next: ["suite"] },
    {
      id: "suite",
      agentId: "tester",
      title: "Run the test suite",
      status: "failed",
      duration: "41s",
      description: "2 tests still expect per-line rounding.",
      next: ["update"],
    },
    { id: "update", agentId: "coder", title: "Update the old tests", status: "done", duration: "43s", next: ["rerun"] },
    {
      id: "rerun",
      agentId: "tester",
      title: "Rerun the tests",
      status: "running",
      duration: "18s",
      description: "Running 214 tests against Patch v2.",
      next: ["gate"],
    },
    { id: "gate", agentId: "you", title: "Approve deploy", kind: "gate", status: "pending", next: ["publish", "deploy"] },
    { id: "publish", agentId: "writer", title: "Publish the changelog", status: "pending", next: ["end"] },
    { id: "deploy", agentId: "vercel", title: "Deploy to production", status: "pending", next: ["end"] },
    { id: "end", agentId: "you", title: "Run end", kind: "end", status: "pending" },
  ],
};

const LIVE_HANDOFFS: RunHandoff[] = [
  { id: "h7", from: "coder", to: "tester", what: "Patch v2", state: "in-progress", at: "14:06:14", taskIds: ["update", "rerun"] },
  { id: "h6", from: "tester", to: "coder", what: "2 failing tests", state: "handed-over", at: "14:05:31", taskIds: ["suite", "update"] },
  { id: "h5", from: "coder", to: "tester", what: "Patch", state: "failed", at: "14:05:02", taskIds: ["fix", "suite"] },
  { id: "h4", from: "researcher", to: "coder", what: "Root cause", state: "handed-over", at: "14:03:40", taskIds: ["trace", "fix"] },
  { id: "h3", from: "planner", to: "writer", what: "2 tasks", state: "handed-over", at: "14:02:26", taskIds: ["split", "draft"] },
  { id: "h2", from: "planner", to: "researcher", what: "2 tasks", state: "handed-over", at: "14:02:26", taskIds: ["split", "trace"] },
  { id: "h1", from: "you", to: "planner", what: "The request", state: "handed-over", at: "14:02:12", taskIds: ["start", "split"] },
];

/** The live Run / Handoffs screen with its sample data, in one of its page states. */
export function RunHandoffsDemo({ state }: { state: ScreenState }) {
  const live = state === "live";
  return (
    <RunHandoffsScreen
      user={DEMO_USER}
      key={state}
      run={live ? LIVE_RUN : undefined}
      handoffs={live ? LIVE_HANDOFFS : undefined}
      loading={state === "loading"}
      empty={state === "empty"}
      onApprove={() => undefined}
      onReject={() => undefined}
      onStop={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
