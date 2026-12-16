"use client";

import { useState } from "react";
import { Code, FlaskConical, ListTree, Rocket } from "lucide-react";
import { RunLanes } from "agentic-ds-kit";
import type { RunLanesAgent, RunLanesTask } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import styles from "./ComponentDoc.module.css";

const AGENTS: RunLanesAgent[] = [
  { id: "you", name: "You", role: "Owner", person: { initials: "AM" } },
  { id: "planner", name: "Planner", role: "Splits the work", icon: ListTree },
  { id: "coder", name: "Coder", role: "Writes code", icon: Code },
  { id: "tester", name: "Tester", role: "Runs the tests", icon: FlaskConical },
  { id: "vercel", name: "Vercel", role: "Deploys", icon: Rocket },
];

const TASKS: RunLanesTask[] = [
  { id: "start", agentId: "you", title: "Run start", kind: "start", status: "done", next: ["split"] },
  { id: "split", agentId: "planner", title: "Split into tasks", status: "done", duration: "14s", description: "Split the fix into code and tests.", next: ["fix"] },
  { id: "fix", agentId: "coder", title: "Fix invoice rounding", status: "done", duration: "1m 22s", description: "Rounds once per invoice. PR #482.", next: ["suite"] },
  { id: "suite", agentId: "tester", title: "Run the test suite", status: "failed", duration: "41s", description: "2 tests expect per-line rounding.", next: ["update"] },
  { id: "update", agentId: "coder", title: "Update the old tests", status: "done", duration: "43s", next: ["rerun"] },
  { id: "rerun", agentId: "tester", title: "Rerun the tests", status: "done", duration: "1m 02s", next: ["gate"] },
  { id: "gate", agentId: "you", title: "Approve deploy", kind: "gate", status: "waiting", description: "Ship the fix to production.", next: ["deploy"] },
  { id: "deploy", agentId: "vercel", title: "Deploy to production", status: "pending", next: ["end"] },
  { id: "end", agentId: "you", title: "Run end", kind: "end", status: "pending" },
];

const LIVE: RunLanesTask[] = TASKS.map((task) =>
  task.id === "rerun" ? { ...task, status: "running" } : task.id === "gate" ? { ...task, status: "pending" } : task,
);

const noop = () => {};

export function RunLanesDoc() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <AgentDocFrame
      id="runlanes"
      name="RunLanes"
      lede="One multi-agent run as swimlanes. Not AgentOverview's timeline. Not AgentTree."
      summary="Select a card or the gate to open its popover. Escape closes it."
      preview={
        <RunLanes className={styles.frameFull} agents={AGENTS} tasks={TASKS} selectedTaskId={open} onSelectTask={setOpen} onApprove={noop} onReject={noop} />
      }
      usage="RunLanes lays a run out in step order: one lane per agent, a card per task, an elbow connector per handoff. Status is an icon plus a word, planned work is dashed, and the gate's Approve is outline so the page keeps its one solid primary."
      code={`<RunLanes
  agents={agents}
  tasks={tasks}
  selectedTaskId={openId}
  onSelectTask={setOpenId}
  onApprove={approve}
  onReject={reject}
/>`}
      variants={[
        {
          title: "Live — a running card, planned steps dashed",
          about: "The connector into running work is primary; into planned work it is dashed.",
          code: `<RunLanes agents={agents} tasks={tasksSoFar} />`,
          render: <RunLanes className={styles.frameFull} agents={AGENTS} tasks={LIVE} />,
        },
        {
          title: "Loading",
          about: "Lane headers and one card per lane as Skeletons.",
          code: `<RunLanes agents={agents} tasks={[]} loading />`,
          render: <RunLanes className={styles.frameFull} agents={AGENTS} tasks={[]} loading />,
        },
      ]}
    />
  );
}
