import { Code, FlaskConical, ListTree, PenLine, Rocket, Search } from "lucide-react";
import type { RunHandoff, RunHandoffsAgent, RunHandoffsRun, RunHandoffsUser, RunHandoffsWorkspace } from "./RunHandoffsScreen.types";

/** Example people and agents for the run, when the app passes none. */
export const SAMPLE_RUN_AGENTS: RunHandoffsAgent[] = [
  { id: "you", name: "You", role: "Owner", person: { initials: "AM" } },
  { id: "planner", name: "Planner", role: "Splits the work", icon: ListTree },
  { id: "researcher", name: "Researcher", role: "Finds causes", icon: Search },
  { id: "coder", name: "Coder", role: "Writes code", icon: Code },
  { id: "tester", name: "Tester", role: "Runs the tests", icon: FlaskConical },
  { id: "writer", name: "Writer", role: "Docs & changelog", icon: PenLine },
  { id: "vercel", name: "Vercel", role: "Deploys", icon: Rocket },
];

/** Example run, waiting on your OK to deploy. */
export const SAMPLE_RUN: RunHandoffsRun = {
  title: "Ship the billing fix",
  status: "waiting",
  tasks: [
    { id: "start", agentId: "you", title: "Run start", kind: "start", status: "done", next: ["split"] },
    {
      id: "split",
      agentId: "planner",
      title: "Split into tasks",
      status: "done",
      duration: "14s",
      description: "Split the fix into cause, code, tests and changelog.",
      next: ["trace", "draft"],
    },
    {
      id: "trace",
      agentId: "researcher",
      title: "Trace the rounding bug",
      status: "done",
      duration: "1m 14s",
      description: "Totals round every line, then add them up: 0.5 cents of drift per line.",
      next: ["fix"],
    },
    {
      id: "draft",
      agentId: "writer",
      title: "Draft the changelog",
      status: "done",
      duration: "48s",
      description: "One entry under Fixed: invoice totals round once, not per line.",
      next: ["gate"],
    },
    {
      id: "fix",
      agentId: "coder",
      title: "Fix invoice rounding",
      status: "done",
      duration: "1m 22s",
      description: "Rounds once per invoice instead of per line. 3 files changed, PR #482.",
      next: ["suite"],
    },
    {
      id: "suite",
      agentId: "tester",
      title: "Run the test suite",
      status: "failed",
      duration: "41s",
      description: "2 tests still expect per-line rounding.",
      next: ["update"],
    },
    {
      id: "update",
      agentId: "coder",
      title: "Update the old tests",
      status: "done",
      duration: "43s",
      description: "The 2 tests now expect one rounding per invoice.",
      next: ["rerun"],
    },
    {
      id: "rerun",
      agentId: "tester",
      title: "Rerun the tests",
      status: "done",
      duration: "1m 02s",
      description: "All 214 tests pass.",
      next: ["gate"],
    },
    {
      id: "gate",
      agentId: "you",
      title: "Approve deploy",
      kind: "gate",
      status: "waiting",
      description: "Ship the fix to production and publish the changelog.",
      next: ["publish", "deploy"],
    },
    { id: "publish", agentId: "writer", title: "Publish the changelog", status: "pending", next: ["end"] },
    { id: "deploy", agentId: "vercel", title: "Deploy to production", status: "pending", next: ["end"] },
    { id: "end", agentId: "you", title: "Run end", kind: "end", status: "pending" },
  ],
};

/** Example handoffs, newest first. */
export const SAMPLE_HANDOFFS: RunHandoff[] = [
  {
    id: "h9",
    from: "tester",
    to: "you",
    what: "Approve deploy",
    state: "needs-you",
    at: "14:07:16",
    taskIds: ["rerun", "gate"],
    detail: {
      title: "Deploy to production?",
      description:
        "Tester handed you a green build: the suite failed once on rounding, Coder sent Patch v2, and the rerun passed. The changelog publishes after the deploy.",
      action: {
        kind: "command",
        command: "vercel deploy --prod",
        note: "main @ 3f2a91c · Patch v2 · 24 of 24 tests pass",
        target: "northwind / production",
      },
    },
  },
  { id: "h8", from: "writer", to: "you", what: "Changelog draft", state: "waiting", at: "14:07:16", taskIds: ["draft"] },
  { id: "h7", from: "coder", to: "tester", what: "Patch v2", state: "handed-over", at: "14:06:14", taskIds: ["update", "rerun"] },
  { id: "h6", from: "tester", to: "coder", what: "2 failing tests", state: "handed-over", at: "14:05:31", taskIds: ["suite", "update"] },
  { id: "h5", from: "coder", to: "tester", what: "Patch", state: "failed", at: "14:05:02", taskIds: ["fix", "suite"] },
  { id: "h4", from: "researcher", to: "coder", what: "Root cause", state: "handed-over", at: "14:03:40", taskIds: ["trace", "fix"] },
  { id: "h3", from: "planner", to: "writer", what: "2 tasks", state: "handed-over", at: "14:02:26", taskIds: ["split", "draft"] },
  { id: "h2", from: "planner", to: "researcher", what: "2 tasks", state: "handed-over", at: "14:02:26", taskIds: ["split", "trace"] },
  { id: "h1", from: "you", to: "planner", what: "The request", state: "handed-over", at: "14:02:12", taskIds: ["start", "split"] },
];

/** App nav brand and the signed-in person at the foot of the nav. */
export const SAMPLE_RUN_WORKSPACE: RunHandoffsWorkspace = { name: "Northwind" };
export const SAMPLE_RUN_USER: RunHandoffsUser = { name: "Alex Morgan", email: "alex@northwind.example" };
