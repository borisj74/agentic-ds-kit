import type { AgentCheckpoint, AgentCheckpointAttempt, AgentCheckpointStatus } from "./AgentCheckpoints.types";

/** What one attempt shows: the rail rows, the branch step, and the tail of the attempt it replaced. */
export interface AttemptView {
  /** Rows on the rail: the steps up to the branch point, then this attempt's own steps. */
  rows: AgentCheckpoint[];
  /** The step this attempt started from, if it branched. The replaced tail hangs under it. */
  branchId?: string;
  /** 1-based number of the attempt it replaced. */
  replacedNumber?: number;
  /** Steps of the replaced attempt after the branch point, drawn faded. */
  replaced: AgentCheckpoint[];
}

/** Index of the attempt that holds a step, searching only attempts before `before`. */
function ownerOf(attempts: AgentCheckpointAttempt[], stepId: string, before: number) {
  for (let index = before - 1; index >= 0; index -= 1) {
    if (attempts[index].steps.some((step) => step.id === stepId)) return index;
  }
  return -1;
}

/** Every step from the first attempt down to `index`, following each branch point. */
export function lineage(attempts: AgentCheckpointAttempt[], index: number, depth = 0): AgentCheckpoint[] {
  const attempt = attempts[index];
  if (!attempt) return [];
  if (!attempt.branchFrom || depth > attempts.length) return attempt.steps;
  const parent = ownerOf(attempts, attempt.branchFrom, index);
  if (parent === -1) return attempt.steps;
  const before = lineage(attempts, parent, depth + 1);
  const cut = before.findIndex((step) => step.id === attempt.branchFrom);
  return [...before.slice(0, cut + 1), ...attempt.steps];
}

/** The rows of one attempt, plus the faded tail of the attempt it replaced (older ones stay in the pager). */
export function attemptView(attempts: AgentCheckpointAttempt[], index: number): AttemptView {
  const attempt = attempts[index];
  if (!attempt) return { rows: [], replaced: [] };
  const rows = lineage(attempts, index);
  if (!attempt.branchFrom) return { rows, replaced: [] };
  const parent = ownerOf(attempts, attempt.branchFrom, index);
  if (parent === -1) return { rows, replaced: [] };
  const before = lineage(attempts, parent);
  const cut = before.findIndex((step) => step.id === attempt.branchFrom);
  return { rows, branchId: attempt.branchFrom, replacedNumber: parent + 1, replaced: before.slice(cut + 1) };
}

/** Clamps an attempt index into range; the default is the newest attempt. */
export function clampAttempt(index: number | undefined, count: number) {
  if (count === 0) return 0;
  if (index === undefined || !Number.isFinite(index)) return count - 1;
  return Math.min(count - 1, Math.max(0, Math.trunc(index)));
}

/** Done and failed steps are checkpoints a run can go back to. */
export function canRewind(status: AgentCheckpointStatus) {
  return status === "done" || status === "failed";
}

/** The visible status word for each step status. */
export const CHECKPOINT_WORD: Record<AgentCheckpointStatus, string> = {
  done: "Done",
  running: "Running",
  failed: "Failed",
  stopped: "Stopped",
  pending: "Pending",
};

/** The time column: the live timer while running, the final time once finished, nothing while pending. */
export function checkpointMeta(step: AgentCheckpoint): string | undefined {
  if (step.status === "pending") return undefined;
  if (step.status === "running") return step.timer ?? step.duration;
  return step.duration ?? step.timer;
}

/** "3/4": the running step (or first unfinished one) over the step count. */
export function progressOf(rows: AgentCheckpoint[]) {
  const open = rows.findIndex((step) => step.status !== "done");
  return { current: open === -1 ? rows.length : open + 1, total: rows.length };
}
