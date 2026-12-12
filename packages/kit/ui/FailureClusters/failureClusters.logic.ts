import type { FailureCluster, FailureClusterStatus, FailureFilters } from "./FailureClusters.types";

/** Pure helpers behind FailureClusters. No React here. */

export const STATUS_LABEL: Record<FailureClusterStatus, string> = {
  new: "New",
  known: "Known",
  fixed: "Fixed",
  regressed: "Regressed",
};

export const STATUSES: FailureClusterStatus[] = ["new", "regressed", "known", "fixed"];

/** Largest first; ties keep their order. */
export function sortClusters(clusters: FailureCluster[]): FailureCluster[] {
  return clusters
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.count - a.c.count || a.i - b.i)
    .map(({ c }) => c);
}

/** The triage groups, in order: what needs a person, then known causes, then fixed ones. */
export type TriageGroup = "attention" | "known" | "fixed";

export const TRIAGE_GROUPS: TriageGroup[] = ["attention", "known", "fixed"];

export function triageGroup(status: FailureClusterStatus): TriageGroup {
  if (status === "known") return "known";
  if (status === "fixed") return "fixed";
  return "attention";
}

/** Regressed before New inside Needs a look; then largest first. */
const STATUS_RANK: Record<FailureClusterStatus, number> = { regressed: 0, new: 1, known: 2, fixed: 3 };

/**
 * Triage order: Needs a look (Regressed, then New, each largest first), Known, Fixed. Ties keep
 * their order.
 */
export function triageOrder(clusters: FailureCluster[]): FailureCluster[] {
  return sortClusters(clusters)
    .map((c, i) => ({ c, i }))
    .sort((a, b) => STATUS_RANK[a.c.status] - STATUS_RANK[b.c.status] || a.i - b.i)
    .map(({ c }) => c);
}

export interface ClusterGroup {
  group: TriageGroup;
  clusters: FailureCluster[];
  /** Failed runs in the group. */
  total: number;
}

/** The clusters split into their non-empty triage groups, in triage order. */
export function groupClusters(clusters: FailureCluster[]): ClusterGroup[] {
  const ordered = triageOrder(clusters);
  return TRIAGE_GROUPS.map((group) => {
    const inGroup = ordered.filter((c) => triageGroup(c.status) === group);
    return { group, clusters: inGroup, total: inGroup.reduce((sum, c) => sum + c.count, 0) };
  }).filter((g) => g.clusters.length > 0);
}

/** Filtered by status and agent, in triage order. */
export function filterClusters(clusters: FailureCluster[], filters: FailureFilters = {}): FailureCluster[] {
  return triageOrder(clusters).filter(
    (c) => (!filters.status || c.status === filters.status) && (!filters.agent || c.agents.some((a) => a.name === filters.agent)),
  );
}

/** The error's first line, as the row shows it. */
export function errorLine(error: string | string[]): string {
  const first = Array.isArray(error) ? (error[0] ?? "") : error;
  return first.split("\n")[0];
}

/** The average per bucket, rounded, and how the last bucket compares to it. */
export function chartRead(trend: number[]): { last: number; average: number; ratio: number } {
  if (trend.length === 0) return { last: 0, average: 0, ratio: 0 };
  const mean = trend.reduce((sum, n) => sum + n, 0) / trend.length;
  const last = trend[trend.length - 1];
  return { last, average: Math.round(mean), ratio: mean > 0 ? last / mean : 0 };
}

export type TrendDirection = "up" | "down" | "flat" | "new";

/**
 * The trend in words, as counts: the last bucket against the one before, e.g. "4 more than the
 * previous period". Words, not status colours: the status Badge says whether it is a problem.
 */
export function trendWords(trend: number[]): { direction: TrendDirection; text: string } {
  if (trend.length < 2) return { direction: "flat", text: "Not enough data" };
  const last = trend[trend.length - 1];
  const prev = trend[trend.length - 2];
  if (prev === 0 && last === 0) return { direction: "flat", text: "None lately" };
  if (prev === 0) return { direction: "new", text: "New this period" };
  if (last === 0) return { direction: "down", text: "None this period" };
  const change = last - prev;
  if (change === 0) return { direction: "flat", text: "Same as the previous period" };
  return change > 0
    ? { direction: "up", text: `${change} more than the previous period` }
    : { direction: "down", text: `${-change} fewer than the previous period` };
}

export function agentNames(clusters: FailureCluster[]): string[] {
  return [...new Set(clusters.flatMap((c) => c.agents.map((a) => a.name)))];
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
