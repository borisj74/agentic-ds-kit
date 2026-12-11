import type { AgentSetupAction, AgentSetupDryRun, AgentSetupFilter } from "./AgentSetup.types";

export const FILTERS: { id: AgentSetupFilter; label: string; short: string }[] = [
  { id: "all", label: "All", short: "all" },
  { id: "send", label: "Would send", short: "send" },
  { id: "ask", label: "Asks you", short: "ask you" },
  { id: "pause", label: "Paused", short: "paused" },
  { id: "skip", label: "Skipped", short: "skipped" },
];

/** The actions for one filter. */
export function filterActions(actions: AgentSetupAction[], filter: AgentSetupFilter): AgentSetupAction[] {
  return filter === "all" ? actions : actions.filter((action) => action.kind === filter);
}

/** Rows grouped under their day, days in first-seen order, rows in given order. */
export function groupByDay(actions: AgentSetupAction[]): { day: string; actions: AgentSetupAction[] }[] {
  const groups: { day: string; actions: AgentSetupAction[] }[] = [];
  for (const action of actions) {
    const last = groups.find((group) => group.day === action.day);
    if (last) last.actions.push(action);
    else groups.push({ day: action.day, actions: [action] });
  }
  return groups;
}

/** How many more the open filter has than the rows passed. */
export function remaining(dryRun: AgentSetupDryRun, filter: AgentSetupFilter): number {
  return Math.max(0, dryRun.counts[filter] - filterActions(dryRun.actions, filter).length);
}

/** The mono count line under the narrow Select: "31 send · 3 ask you · 6 paused · 8 skipped". */
export function countLine(dryRun: AgentSetupDryRun): string {
  return FILTERS.filter((filter) => filter.id !== "all")
    .map((filter) => `${dryRun.counts[filter.id]} ${filter.short}`)
    .join(" · ");
}

/** The checks that failed; the dry run passed when there are none. */
export function failedChecks(dryRun: AgentSetupDryRun) {
  return dryRun.checks.filter((check) => !check.passed);
}
