import type { AgentMonitorStep } from "../AgentMonitor/AgentMonitor.types";
import type { AgentTrailStep, AgentTrailStepStatus } from "../AgentTrail/AgentTrail.types";
import type { AgentTreeNode } from "../AgentTree/AgentTree.types";
import type { ToolCallStatus } from "../ToolCallCard/ToolCallCard.types";
import type { RunDetailStep, RunDetailStepStatus } from "./RunDetail.types";

/** Pure helpers behind RunDetail: one step list mapped onto each part. No React here. */

const TRAIL_STATUS: Record<RunDetailStepStatus, AgentTrailStepStatus> = {
  done: "done",
  running: "running",
  waiting: "approval",
  failed: "failed",
  pending: "pending",
};

const CALL_STATUS: Record<Exclude<RunDetailStepStatus, "pending">, ToolCallStatus> = {
  done: "done",
  running: "running",
  waiting: "running",
  failed: "error",
};

/** The time strip: what has started. Pending steps are not in it yet. */
export function monitorSteps(steps: RunDetailStep[]): AgentMonitorStep[] {
  return steps
    .filter((step) => step.status !== "pending")
    .map(({ id, tool, status, icon, target, duration, tokens, cost, started }) => ({
      id,
      tool,
      status: status as AgentMonitorStep["status"],
      icon,
      target,
      duration,
      tokens,
      cost,
      started,
    }));
}

/** The trail: every step, planned ones included. The sublabel is the tool and its target. */
export function trailSteps(steps: RunDetailStep[], toolOnly = false): AgentTrailStep[] {
  return steps.map((step) => ({
    id: step.id,
    label: step.label ?? step.tool,
    status: TRAIL_STATUS[step.status],
    duration: step.duration,
    timer: step.timer,
    sublabel: toolOnly ? step.tool : [step.tool, step.target].filter(Boolean).join(" "),
  }));
}

/** Every started step, in step order: the calls column of calls="all". */
export function startedSteps(steps: RunDetailStep[]): RunDetailStep[] {
  return steps.filter((step) => step.status !== "pending");
}

/** ToolCallCard props for a step, or null for a pending one (no call yet). */
export function toolCallFor(step: RunDetailStep | undefined) {
  if (!step || step.status === "pending") return null;
  return {
    name: step.tool,
    summary: step.status === "waiting" ? "Waiting for your approval" : step.target,
    status: CALL_STATUS[step.status],
    duration: step.status === "running" || step.status === "waiting" ? step.timer ?? step.duration : step.duration,
    args: step.args,
    result: step.result,
    resultMeta: step.resultMeta,
    error: step.status === "failed" ? step.error : undefined,
    attempt: step.status === "failed" ? step.attempt : undefined,
  };
}

/** Every node id in the tree. */
function nodeIds(node: AgentTreeNode): string[] {
  return [node.id, ...(node.children ?? []).flatMap(nodeIds)];
}

/** Tree node to select: the agent that ran the step (if it is in the tree). */
export function agentForStep(steps: RunDetailStep[], stepId: string | null | undefined, root: AgentTreeNode | undefined): string | null {
  if (!root) return null;
  const step = stepId ? steps.find((item) => item.id === stepId) : undefined;
  if (!step) return null;
  return nodeIds(root).includes(step.agentId) ? step.agentId : null;
}

/**
 * Step to select for a tree node: that agent's open step (waiting, running, failed) if it has
 * one, else its latest started step, else its first planned step. Null when it has no steps.
 */
export function stepForAgent(steps: RunDetailStep[], agentId: string): string | null {
  const own = steps.filter((step) => step.agentId === agentId);
  const started = own.filter((step) => step.status !== "pending");
  const open = started.find((step) => step.status === "waiting" || step.status === "running" || step.status === "failed");
  return (open ?? started[started.length - 1] ?? own[0])?.id ?? null;
}

/** The step to retry from the run's own Retry: the last failed step. */
export function lastFailedStep(steps: RunDetailStep[]): string | null {
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    if (steps[index].status === "failed") return steps[index].id;
  }
  return null;
}

/** The step a tree node's Retry retries: that agent's last failed step. */
export function failedStepForAgent(steps: RunDetailStep[], agentId: string): string | null {
  return lastFailedStep(steps.filter((step) => step.agentId === agentId));
}

/** "3 of 7 steps done · 1 waiting" for the block's lead line. */
export function runSummary(steps: RunDetailStep[]): string {
  const done = steps.filter((step) => step.status === "done").length;
  const waiting = steps.filter((step) => step.status === "waiting").length;
  const failed = steps.filter((step) => step.status === "failed").length;
  const parts = [`${done} of ${steps.length} steps done`];
  if (waiting) parts.push(`${waiting} waiting for you`);
  if (failed) parts.push(`${failed} failed`);
  return parts.join(" · ");
}

/* calls="inline" ---------------------------------------------------------------------------- */

/** A failed step and the later step that retried it and passed: one recovered row in the trail. */
export interface RetryFold {
  failed: RunDetailStep;
  retry: RunDetailStep;
}

/**
 * Failed steps whose retry passed, keyed by the failed step's id. A retry names its failed step
 * with retryOf; a retryOf that points nowhere, at a step that did not fail, or a retry that has
 * not passed yet leaves both steps as they are.
 */
export function retryFolds(steps: RunDetailStep[]): Map<string, RetryFold> {
  const folds = new Map<string, RetryFold>();
  for (const retry of steps) {
    if (!retry.retryOf || retry.status !== "done") continue;
    const failed = steps.find((step) => step.id === retry.retryOf);
    if (!failed || failed.status !== "failed" || folds.has(failed.id)) continue;
    folds.set(failed.id, { failed, retry });
  }
  return folds;
}

/** The row a step shows on in the inline trail: a folded retry shows on its failed step's row. */
export function inlineRowId(steps: RunDetailStep[], stepId: string | null | undefined): string | null {
  if (!stepId) return null;
  for (const fold of retryFolds(steps).values()) {
    if (fold.retry.id === stepId) return fold.failed.id;
  }
  return stepId;
}

/** The inline trail: every step, a failed step and its passing retry folded into one done row. */
export function inlineTrailSteps(steps: RunDetailStep[]): AgentTrailStep[] {
  const folds = retryFolds(steps);
  const folded = new Set([...folds.values()].map((fold) => fold.retry.id));
  return steps
    .filter((step) => !folded.has(step.id))
    .map((step) => {
      const fold = folds.get(step.id);
      if (!fold) {
        return {
          id: step.id,
          label: step.label ?? step.tool,
          status: TRAIL_STATUS[step.status],
          duration: step.duration,
          timer: step.timer,
          sublabel: [step.tool, step.target].filter(Boolean).join(" "),
        };
      }
      const { failed, retry } = fold;
      return {
        id: failed.id,
        label: failed.label ?? failed.tool,
        status: "done" as const,
        duration: [failed.duration, retry.duration].filter(Boolean).join(" + ") || undefined,
        statusLabel: "Passed on retry · failed once",
        sublabel: [retry.tool, retry.target].filter(Boolean).join(" "),
      };
    });
}

/** A step is open while it is not done, unless it failed and its retry passed. */
function isOpenStep(steps: RunDetailStep[], step: RunDetailStep, folds: Map<string, RetryFold>) {
  if (step.status === "done") return false;
  return !(step.status === "failed" && folds.has(step.id));
}

/** The inline trail counter, over every step: the first open step over the step count ("6/8"). */
export function inlineProgress(steps: RunDetailStep[]): { current: number; total: number } {
  const folds = retryFolds(steps);
  const open = steps.findIndex((step) => isOpenStep(steps, step, folds));
  return { current: open === -1 ? steps.length : open + 1, total: steps.length };
}

/**
 * "4 of 8 steps done · waiting on you to run the staging migration" for the inline lead line. A
 * failed step whose retry passed is recovered: not counted as failed.
 */
export function inlineSummary(steps: RunDetailStep[]): string {
  const folds = retryFolds(steps);
  const done = steps.filter((step) => step.status === "done").length;
  const failed = steps.filter((step) => step.status === "failed" && !folds.has(step.id)).length;
  const waiting = steps.find((step) => step.status === "waiting");
  const parts = [`${done} of ${steps.length} steps done`];
  if (waiting) {
    const label = waiting.label ?? waiting.tool;
    parts.push(`waiting on you to ${label.charAt(0).toLowerCase()}${label.slice(1)}`);
  }
  if (failed) parts.push(`${failed} failed`);
  return parts.join(" · ");
}

/** The step inline opens first: the last failed step (folded or not), else none. */
export function inlineStartStep(steps: RunDetailStep[]): string | null {
  return lastFailedStep(steps);
}

/** The tree without notes on waiting agents: the ApprovalCard on top already asks once. */
export function withoutWaitingNotes(node: AgentTreeNode): AgentTreeNode {
  const own = node.status === "waiting" && node.note !== undefined ? { ...node, note: undefined } : node;
  return own.children ? { ...own, children: own.children.map(withoutWaitingNotes) } : own;
}
