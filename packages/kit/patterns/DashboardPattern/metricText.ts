import type { ScorecardProps } from "../../ui/Scorecard";
import type { DashboardMetric } from "./dashboard-data";

/** "Overdue · 14 invoices" → "Overdue": the tile label without its count. */
export function shortName(label: string): string {
  return label.split(" · ")[0];
}

/**
 * The phone tile label: the name's first word and the count, if any. "Collected in November" →
 * "Collected", "Overdue · 14 invoices" → "Overdue · 14", "Failed payments · 3" → "Failed · 3".
 */
export function compactLabel(label: string): string {
  const [name, ...rest] = label.split(" · ");
  const first = name.split(" ")[0];
  const count = rest.join(" · ").match(/\d[\d,.]*/)?.[0];
  return count ? `${first} · ${count}` : first;
}

const MONTH_NAMES: Record<string, string> = {
  Jan: "January",
  Feb: "February",
  Mar: "March",
  Apr: "April",
  May: "May",
  Jun: "June",
  Jul: "July",
  Aug: "August",
  Sep: "September",
  Oct: "October",
  Nov: "November",
  Dec: "December",
};

/** "Aug 28" or "Aug" → "August": where the chart starts, for "since August". Other labels pass through. */
export function sinceFor(label: string): string {
  return MONTH_NAMES[label.split(" ")[0]] ?? label;
}

/** Scorecard arrow from the delta text's sign, else from where the period's line went. */
export function trendFor(m: DashboardMetric): NonNullable<ScorecardProps["trend"]> {
  const sign = m.delta.trim()[0];
  if (sign === "+") return "up";
  if (sign === "-" || sign === "−") return "down";
  const first = m.series.current[0];
  const latest = m.series.current[m.series.current.length - 1];
  if (first === undefined || latest === undefined || first === latest) return "flat";
  return latest > first ? "up" : "down";
}

/**
 * Which way is good, read from the delta's tone: a success tone means this move is good, a warning
 * or danger tone means the other way is. Undefined for a flat move or a neutral tone.
 */
export function goodWhenFor(m: DashboardMetric): ScorecardProps["goodWhen"] {
  const trend = trendFor(m);
  if (trend !== "up" && trend !== "down") return undefined;
  if (m.deltaTone === "success") return trend;
  if (m.deltaTone === "danger" || m.deltaTone === "warning") return trend === "up" ? "down" : "up";
  return undefined;
}

export interface FindingParts {
  /** "Up", "Down" or "Flat". */
  lead: string;
  /** The change over the chart, e.g. "$40.6k". Empty when flat. */
  figure: string;
  /** The rest of the sentence, e.g. " since August, $7.4k short of target". */
  rest: string;
  /** Whether the change is good news (tints the figure), or undefined when it is neither. */
  good: boolean | undefined;
}

/**
 * The chart's finding in parts: the change over the chart, then the distance to the reference.
 * The reference label's first word names it (Target, Goal, Limit). Null with no points.
 */
export function findingParts(m: DashboardMetric, since?: string): FindingParts | null {
  const values = m.series.current;
  const first = values[0];
  const latest = values[values.length - 1];
  if (first === undefined || latest === undefined || !Number.isFinite(first) || !Number.isFinite(latest)) return null;
  const change = latest - first;
  const kind = m.reference.label.split(" ")[0].toLowerCase();
  const gap = latest - m.reference.value;
  const under = kind === "target" || kind === "goal" ? "short of" : "under";
  const distance = gap === 0 ? `at ${kind}` : `${m.format(Math.abs(gap))} ${gap < 0 ? under : "over"} ${kind}`;
  const when = since ? ` since ${since}` : "";
  const goodWhen = goodWhenFor(m);
  if (change === 0) return { lead: "Flat", figure: "", rest: `${when}, ${distance}`, good: undefined };
  return {
    lead: change > 0 ? "Up" : "Down",
    figure: m.format(Math.abs(change)),
    rest: `${when}, ${distance}`,
    good: goodWhen ? (change > 0) === (goodWhen === "up") : undefined,
  };
}

/**
 * The finding as one sentence, e.g. "Up $40.6k since August, $7.4k short of target". With no
 * points it is the metric's name.
 */
export function findingFor(m: DashboardMetric, since?: string): string {
  const parts = findingParts(m, since);
  if (!parts) return shortName(m.label);
  return `${parts.lead}${parts.figure ? ` ${parts.figure}` : ""}${parts.rest}`;
}
