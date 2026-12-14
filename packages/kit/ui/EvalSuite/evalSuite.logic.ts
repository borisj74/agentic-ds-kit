import type { EvalCase, EvalResult, EvalView } from "./EvalSuite.types";

/** Pure helpers behind EvalSuite. No React here. */

export const RESULT_LABEL: Record<EvalResult, string> = { pass: "Pass", fail: "Fail", error: "Error" };

export function isRegression(c: EvalCase): boolean {
  return c.baseline.result === "pass" && c.candidate.result !== "pass";
}

export function isImprovement(c: EvalCase): boolean {
  return c.baseline.result !== "pass" && c.candidate.result === "pass";
}

export function isReviewed(c: EvalCase): boolean {
  return Boolean(c.accepted || c.flagged);
}

/** A case whose result changed between the versions: a regression or an improvement. */
export function isChange(c: EvalCase): boolean {
  return isRegression(c) || isImprovement(c);
}

export function improvements(cases: EvalCase[]): EvalCase[] {
  return cases.filter(isImprovement);
}

/** Review column: only regressions need a review; accepted wins over flagged. */
export function reviewState(c: EvalCase): "review" | "accepted" | "flagged" | null {
  if (!isRegression(c)) return null;
  return c.accepted ? "accepted" : c.flagged ? "flagged" : "review";
}

export function regressions(cases: EvalCase[]): EvalCase[] {
  return cases.filter(isRegression);
}

export function unreviewedRegressions(cases: EvalCase[]): EvalCase[] {
  return cases.filter((c) => isRegression(c) && !isReviewed(c));
}

function rank(c: EvalCase): number {
  if (isRegression(c)) return 0;
  if (c.candidate.result === "error") return 1;
  if (isImprovement(c)) return 2;
  return 3;
}

/** Regressions first, then errors, improvements, the rest; stable within each. */
export function sortCases(cases: EvalCase[]): EvalCase[] {
  return cases
    .map((c, i) => ({ c, i }))
    .sort((a, b) => rank(a.c) - rank(b.c) || a.i - b.i)
    .map(({ c }) => c);
}

export function viewCases(cases: EvalCase[], view: EvalView, filters: { tag?: string; dataset?: string } = {}): EvalCase[] {
  return sortCases(cases).filter(
    (c) =>
      (view === "all" ||
        (view === "changed" ? isChange(c) : view === "regressions" ? isRegression(c) : isImprovement(c))) &&
      (!filters.tag || (c.tags ?? []).includes(filters.tag)) &&
      (!filters.dataset || c.dataset === filters.dataset),
  );
}

export function signed(value: number, digits = 2): string {
  const fixed = Math.abs(value).toFixed(digits);
  if (Number(fixed) === 0) return (0).toFixed(digits);
  return `${value > 0 ? "+" : "−"}${fixed}`;
}

export function percent(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

export function money(value: number, currency = "USD", locale = "en"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value);
  } catch {
    return `${value.toFixed(3)} ${currency}`;
  }
}

/** A signed money change with three decimals, e.g. "+$0.004" or "−$0.002". */
export function signedMoney(value: number, currency = "USD", locale = "en"): string {
  const abs = money(Math.abs(value), currency, locale);
  if (Number(Math.abs(value).toFixed(3)) === 0) return money(0, currency, locale);
  return `${value > 0 ? "+" : "−"}${abs}`;
}

export function ms(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`;
}

export interface ReasonGroup {
  /** Stable key: the reason label, or "" for cases without a reason. */
  key: string;
  label: string;
  summary?: string;
  /** worse: the group's cases regressed; better: they improved. */
  change: "worse" | "better";
  cases: EvalCase[];
  /** Cases in the group not yet accepted or flagged (regressions only; improvements need no review). */
  unreviewed: EvalCase[];
}

export const OTHER_REASON = "Other regressions";
export const OTHER_IMPROVEMENT = "Other improvements";

function group(cases: EvalCase[], change: ReasonGroup["change"], other: string): ReasonGroup[] {
  const groups = new Map<string, ReasonGroup>();
  for (const c of cases) {
    const key = c.reason?.label.trim() ?? "";
    let g = groups.get(key);
    if (!g) {
      g = { key, label: key || other, summary: c.reason?.summary, change, cases: [], unreviewed: [] };
      groups.set(key, g);
    }
    if (!g.summary && c.reason?.summary) g.summary = c.reason.summary;
    g.cases.push(c);
    if (change === "worse" && !isReviewed(c)) g.unreviewed.push(c);
  }
  const rest = groups.get("");
  groups.delete("");
  return rest ? [...groups.values(), rest] : [...groups.values()];
}

/**
 * Regressions grouped by reason label, in the order each label first appears in `cases`. Regressions
 * without a reason go in a last "Other regressions" group. The first summary seen wins for a label.
 */
export function groupByReason(cases: EvalCase[]): ReasonGroup[] {
  return group(regressions(cases), "worse", OTHER_REASON);
}

/**
 * The Changed view: regression groups first, then improvement groups, each by reason label in
 * first-seen order. Improvements without a reason go in a last "Other improvements" group.
 */
export function groupChanges(cases: EvalCase[]): ReasonGroup[] {
  return [...groupByReason(cases), ...group(improvements(cases), "better", OTHER_IMPROVEMENT)];
}

/** Score change as "−0.62 of 1", or "No score" when either run has none. */
export function scoreChange(c: EvalCase): string {
  return c.candidate.score !== undefined && c.baseline.score !== undefined ? `${signed(c.candidate.score - c.baseline.score)} of 1` : "No score";
}

/** Cost change in currency, or "—" when either run has no cost. */
export function costChange(c: EvalCase, currency = "USD"): string {
  return c.candidate.cost !== undefined && c.baseline.cost !== undefined ? signedMoney(c.candidate.cost - c.baseline.cost, currency) : "—";
}

export type PhrasePart = { text: string; changed: boolean };

/**
 * Splits two replies into shared and changed parts (common start and end, by word), so the open case
 * can emphasise the phrase that changed in each. Spaces and punctuation at the edges of the change
 * stay plain, so the emphasis starts and ends on a word.
 */
export function changedPhrase(before: string, after: string): { before: PhrasePart[]; after: PhrasePart[] } {
  const tokens = (text: string) => text.split(/(\s+|[.,;:!?])/).filter(Boolean);
  const a = tokens(before);
  const b = tokens(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const plain = (t: string) => /^(\s+|[.,;:!?])$/.test(t);
  const parts = (words: string[]): PhrasePart[] => {
    let from = start;
    let to = words.length - end;
    while (from < to && plain(words[from])) from++;
    while (to > from && plain(words[to - 1])) to--;
    return [
      { text: words.slice(0, from).join(""), changed: false },
      { text: words.slice(from, to).join(""), changed: true },
      { text: words.slice(to).join(""), changed: false },
    ].filter((p) => p.text.length > 0);
  };
  return { before: parts(a), after: parts(b) };
}

export function distinct(values: string[]): string[] {
  return [...new Set(values)];
}
