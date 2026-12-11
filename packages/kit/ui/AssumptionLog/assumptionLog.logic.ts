import type { Assumption, AssumptionFilter, AssumptionStep, ConfidenceLevel } from "./AssumptionLog.types";

/** Pure helpers behind AssumptionLog. No React here. */

export const LEVEL_LABEL: Record<ConfidenceLevel, string> = { low: "Low", medium: "Medium", high: "High" };

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/** 0–1 confidence as a word: below 0.5 Low, below 0.8 Medium, else High. */
export function confidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence < 0.5) return "low";
  if (confidence < 0.8) return "medium";
  return "high";
}

export function openCount(items: Assumption[]): number {
  return items.filter((item) => item.status === "open").length;
}

/** Open rows first, weakest first; then the rest in their given order. */
export function sortAssumptions(items: Assumption[]): Assumption[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const ao = a.item.status === "open" ? 0 : 1;
      const bo = b.item.status === "open" ? 0 : 1;
      if (ao !== bo) return ao - bo;
      if (ao === 0 && a.item.confidence !== b.item.confidence) return a.item.confidence - b.item.confidence;
      return a.index - b.index;
    })
    .map(({ item }) => item);
}

export function filterAssumptions(items: Assumption[], filter: AssumptionFilter): Assumption[] {
  return filter === "all" ? items : items.filter((item) => item.status === filter);
}

/** The open assumption with the lowest confidence, or undefined. */
export function weakestOpen(items: Assumption[]): Assumption | undefined {
  return sortAssumptions(items).find((item) => item.status === "open");
}

/** Empty-state title per filter. */
export function emptyTitle(filter: AssumptionFilter): string {
  if (filter === "open") return "Nothing left to check";
  if (filter === "confirmed") return "No confirmed assumptions yet";
  if (filter === "corrected") return "No corrections yet";
  return "The agent made no assumptions";
}

/** Steps as { label, done } whatever form they came in. */
export function normalizeSteps(steps: AssumptionStep[] | undefined): { label: string; done: boolean }[] {
  return (steps ?? []).map((step) => (typeof step === "string" ? { label: step, done: false } : { label: step.label, done: step.done === true }));
}

/**
 * Steps the agent redoes when the guess is corrected: the done ones when any step carries done,
 * otherwise every step (plain string steps).
 */
export function redoCount(steps: AssumptionStep[] | undefined): number {
  const list = steps ?? [];
  const marked = list.some((step) => typeof step !== "string" && step.done !== undefined);
  return marked ? normalizeSteps(list).filter((step) => step.done).length : list.length;
}

/** The open assumption in focus: the one asked for while it is still open, else the weakest open one. */
export function focusAssumption(items: Assumption[], focusId: string | null): Assumption | undefined {
  const asked = focusId ? items.find((item) => item.id === focusId && item.status === "open") : undefined;
  return asked ?? weakestOpen(items);
}
