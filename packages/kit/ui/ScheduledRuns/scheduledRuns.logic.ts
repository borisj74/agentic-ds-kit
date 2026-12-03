import type { KitLabels, RelativeUnit } from "../shared/labels";
import type { ScheduledRun } from "./ScheduledRuns.types";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * A distance in ms as a whole amount of one unit: seconds under a minute, then minutes, hours, days.
 * Rounds down, so "in 4 min" never claims more time than is left.
 */
export function relativeParts(ms: number): { amount: number; unit: RelativeUnit } {
  const abs = Math.max(0, ms);
  if (abs < MINUTE) return { amount: Math.floor(abs / SECOND), unit: "second" };
  if (abs < HOUR) return { amount: Math.floor(abs / MINUTE), unit: "minute" };
  if (abs < DAY) return { amount: Math.floor(abs / HOUR), unit: "hour" };
  return { amount: Math.floor(abs / DAY), unit: "day" };
}

/** Only an active row shows a next run; paused and running rows never do. */
export function showsNextRun(run: ScheduledRun): run is ScheduledRun & { nextRunAt: number } {
  return run.state === "active" && typeof run.nextRunAt === "number";
}

/**
 * How often the clock ticks: every second while a run is in progress or any next run is under two
 * minutes away (the countdown counts seconds there, and a run that finishes needs a fresh clock),
 * else every 15 seconds, enough for minute steps.
 */
export function tickInterval(runs: readonly ScheduledRun[], now: number): number {
  const soon = runs.some((run) => run.state === "running" || (showsNextRun(run) && run.nextRunAt - now < 2 * MINUTE));
  return soon ? SECOND : 15 * SECOND;
}

/** The leading mark: the state while running or paused, else the last result (queued when it never ran). */
export type ScheduledRunMark = "running" | "paused" | "done" | "failed" | "skipped" | "queued";

export function markOf(run: ScheduledRun): ScheduledRunMark {
  if (run.state === "running") return "running";
  if (run.state === "paused") return "paused";
  return run.lastRun?.result ?? "queued";
}

/**
 * Every text the meta slot can show: Running…, Paused and a next run at its widest, in the reader's own
 * KitLabels. The list measures the widest once and gives every row's slot that width, so the name column
 * never changes when a row's state does.
 */
export function metaTexts(labels: KitLabels): string[] {
  return [
    labels.running,
    labels.paused,
    labels.nextRun(labels.relativeIn(0, "second")),
    labels.nextRun(labels.relativeIn(59, "second")),
    labels.nextRun(labels.relativeIn(59, "minute")),
    labels.nextRun(labels.relativeIn(23, "hour")),
    labels.nextRun(labels.relativeIn(99, "day")),
  ];
}
