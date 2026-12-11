import type { AgentSpendSpike, AgentSpendSplit, AgentSpendSplitBy } from "./AgentSpend.types";

/** Split views in the order the switcher shows them. */
export const SPLIT_ORDER: AgentSpendSplitBy[] = ["agent", "project", "model"];

/** Whole-unit money, like $4,000. Falls back to the plain number for an unknown currency code. */
export function moneyFormatter(currency = "USD"): (value: number) => string {
  try {
    const format = new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 });
    return (value) => format.format(Math.round(value));
  } catch {
    return (value) => Math.round(value).toLocaleString("en-US");
  }
}

/** Whole percent of a part in a whole, never below 0; 0 when the whole is not positive. */
export function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.max(0, Math.round((part / whole) * 100)) : 0;
}

/** Spend per day from a running total: the first day is its own value. */
export function perDay(running: readonly number[]): number[] {
  return running.map((value, index) => (index === 0 ? value : value - (running[index - 1] ?? 0)));
}

/** The split views that have rows, in switcher order. */
export function splitViews(split: AgentSpendSplit | undefined): AgentSpendSplitBy[] {
  return SPLIT_ORDER.filter((by) => (split?.[by]?.length ?? 0) > 0);
}

/** Spikes pinned on the chart: open and expected ones whose day is in the period. */
export function pinnedSpikes(spikes: readonly AgentSpendSpike[], labels: readonly string[]) {
  return spikes.flatMap((spike) => {
    const index = labels.indexOf(spike.day);
    return spike.status !== "checked" && index >= 0 ? [{ spike, index, extra: spike.amount - spike.usual }] : [];
  });
}

/**
 * Axis labels to paint: the first day, today (as "Today"), the middle (wide only), the day the
 * budget runs out and the last day. Others are left blank. Labels too close to a kept one drop.
 */
export function axisIndexes(count: number, today: number, overOn: number | undefined, compact: boolean): Set<number> {
  if (count <= 0) return new Set();
  const last = count - 1;
  // Most telling first: today, the day the budget runs out, the ends, then the middle.
  const wanted = [today, ...(overOn !== undefined ? [overOn] : []), last, 0, ...(compact ? [] : [Math.floor(count / 2) - 1])];
  const minGap = compact ? 4 : 3;
  // Important labels claim their place first; a filler label only shows when it clears them.
  const kept: number[] = [];
  for (const index of wanted) {
    if (index < 0 || index > last) continue;
    if (kept.some((other) => Math.abs(other - index) < minGap)) continue;
    kept.push(index);
  }
  return new Set(kept);
}
