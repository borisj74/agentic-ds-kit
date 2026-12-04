import type { RunCostStatus } from "./RunCost.types";

/** 0–100, clamped. A cap of 0 or less reads as full. */
export function sharePercent(spent: number, cap: number): number {
  if (!(cap > 0)) return 100;
  return Math.min(100, Math.max(0, (spent / cap) * 100));
}

/** The tick's spot on the track, 0–100. */
export function tickPercent(pauseAt: number): number {
  return Number.isFinite(pauseAt) ? Math.min(100, Math.max(0, pauseAt)) : 80;
}

/** True when the fill moved from under the tick to at or past it: one pulse per crossing. */
export function crossedTick(previousShare: number, share: number, pauseAt: number): boolean {
  const tick = tickPercent(pauseAt);
  return previousShare < tick && share >= tick;
}

/** Formats an amount: money with currency, else a number with up to two decimals. */
export function formatAmount(value: number, currency?: string): string {
  if (currency) {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
    } catch {
      // An unknown code falls back to the plain number.
    }
  }
  return value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/** "4.20 of 10.00 credits" or "$4.20 of $10.00". */
export function amountsText(spent: number, cap: number, unit: string, currency?: string): string {
  const of = `${formatAmount(spent, currency)} of ${formatAmount(cap, currency)}`;
  return currency ? of : `${of} ${unit}`;
}

/** Which footer actions show for a status. */
export function actionsFor(status: RunCostStatus): { pause: boolean; resume: boolean; raise: boolean } {
  return {
    pause: status === "running" || status === "near-cap",
    resume: status === "paused",
    raise: status === "near-cap" || status === "paused",
  };
}

/** What a live change should announce, if anything: entering near-cap or paused, or a higher cap. Spend alone never announces. */
export type RunCostAnnouncement = { kind: "near-cap" } | { kind: "paused" } | { kind: "cap-raised"; cap: number } | null;

export function announcementFor(
  previous: { status: RunCostStatus; cap: number },
  next: { status: RunCostStatus; cap: number },
): RunCostAnnouncement {
  if (next.cap > previous.cap) return { kind: "cap-raised", cap: next.cap };
  if (next.status === previous.status) return null;
  if (next.status === "near-cap") return { kind: "near-cap" };
  if (next.status === "paused") return { kind: "paused" };
  return null;
}
