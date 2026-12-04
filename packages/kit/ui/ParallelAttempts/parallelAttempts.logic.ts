import type { ParallelAttempt } from "./ParallelAttempts.types";

/** The picked id if it names a done attempt; anything else counts as no pick. */
export function resolvePicked(attempts: readonly ParallelAttempt[], picked: string | null | undefined): string | null {
  if (!picked) return null;
  return attempts.some((attempt) => attempt.id === picked && attempt.status === "done") ? picked : null;
}

/** Only a finished attempt can be used. */
export function canPick(attempt: ParallelAttempt): boolean {
  return attempt.status === "done";
}

/** Discard shows on settled attempts that are not the winner. */
export function canDiscard(attempt: ParallelAttempt, picked: string | null): boolean {
  return attempt.status !== "running" && attempt.id !== picked;
}

/** Progress as whole-percent text, clamped to 0–100; undefined when not running or not given. */
export function progressText(attempt: ParallelAttempt): string | undefined {
  if (attempt.status !== "running" || attempt.progress === undefined || !Number.isFinite(attempt.progress)) return undefined;
  return `${Math.round(Math.min(100, Math.max(0, attempt.progress)))}%`;
}

/** "cost · duration", whichever are given. */
export function metaText(attempt: ParallelAttempt): string | undefined {
  const parts = [attempt.cost, attempt.duration].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(" · ") : undefined;
}

/**
 * The first attempt to finish while you watch: kept once set; otherwise the first (in display order)
 * of the attempts that changed to done in this update. A first load never sets it.
 */
export function nextFirst(previous: string | null, attempts: readonly ParallelAttempt[], changed: ReadonlySet<string>): string | null {
  if (previous && attempts.some((attempt) => attempt.id === previous)) return previous;
  return attempts.find((attempt) => changed.has(attempt.id) && attempt.status === "done")?.id ?? null;
}

export interface AttemptWords {
  done: string;
  failed: string;
  picked: string;
}

/** What the live region says for attempts that just finished or failed: "Opus 5.5: Done". Running is never said. */
export function settledAnnouncement(attempts: readonly ParallelAttempt[], changed: ReadonlySet<string>, words: AttemptWords): string {
  return attempts
    .filter((attempt) => changed.has(attempt.id) && attempt.status !== "running")
    .map((attempt) => `${attempt.label}: ${attempt.status === "done" ? words.done : words.failed}`)
    .join(". ");
}

/** What the live region says for a new pick: "Opus 5.5: Picked". Undo is silent. */
export function pickedAnnouncement(attempts: readonly ParallelAttempt[], picked: string | null, words: AttemptWords): string {
  const attempt = picked ? attempts.find((item) => item.id === picked) : undefined;
  return attempt ? `${attempt.label}: ${words.picked}` : "";
}

/** Side by side up to three columns; more wrap. */
export function columnsFor(count: number): number {
  return Math.max(1, Math.min(3, count));
}
