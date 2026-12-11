import type { ChartDatum } from "../shared/chartMath";
import type { DataTableRow } from "../DataTable/DataTable.types";
import type { KpiBoardBreakdown, KpiBoardChart, KpiBoardMetric, KpiBoardRange, KpiBoardValue } from "./KpiBoard.types";

/** Shown on the selected card; the card's accessible name reads it too. */
export const SELECTED_BADGE = "Charted";

const MISSING: KpiBoardValue = { value: "—" };

/** The range in use: the asked one when it exists, else the first. */
export function resolveRange(ranges: KpiBoardRange[], wanted: string | undefined): KpiBoardRange | undefined {
  return ranges.find((range) => range.value === wanted) ?? ranges[0];
}

/** The metric in use: the asked one when it exists, else the first. */
export function resolveMetric(metrics: KpiBoardMetric[], wanted: string | undefined): KpiBoardMetric | undefined {
  return metrics.find((metric) => metric.id === wanted) ?? metrics[0];
}

export function valueFor(metric: KpiBoardMetric, range: string | undefined): KpiBoardValue {
  return (range !== undefined && metric.values[range]) || MISSING;
}

export interface KpiBoardCard {
  id: string;
  label: string;
  value: string;
  delta?: string;
  trend?: KpiBoardValue["trend"];
  deltaTone?: KpiBoardValue["deltaTone"];
  goodWhen?: KpiBoardMetric["goodWhen"];
  hint?: string;
  selected: boolean;
  badge?: string;
  icon?: KpiBoardMetric["icon"];
  iconAppearance?: "tinted";
  sparkline?: number[];
  sparklineVariant?: KpiBoardMetric["sparklineVariant"];
  sparklineTone?: KpiBoardMetric["sparklineTone"];
  sparklineCurve?: "smooth";
  sparklineMarker?: boolean;
  deltaAppearance: "badge";
}

/**
 * Scorecard props per metric for one range: the selected one carries the badge. An icon sits on a
 * tinted tile; with sparklineVariant the card draws the metric's own series for the range, smooth,
 * with a dot on the latest point.
 */
export function cardsFor(
  metrics: KpiBoardMetric[],
  range: KpiBoardRange | undefined,
  selectedId: string | undefined,
  series: Record<string, Record<string, ChartDatum[]>> = {},
): KpiBoardCard[] {
  return metrics.map((metric) => {
    const figures = valueFor(metric, range?.value);
    const selected = metric.id === selectedId;
    const points = metric.sparklineVariant ? seriesFor(series, metric.id, range?.value).map((datum) => datum.value) : [];
    const look = {
      deltaAppearance: "badge" as const,
      ...(metric.icon ? { icon: metric.icon, iconAppearance: "tinted" as const } : {}),
      ...(points.length > 1
        ? {
            sparkline: points,
            sparklineVariant: metric.sparklineVariant,
            sparklineTone: metric.sparklineTone,
            sparklineCurve: "smooth" as const,
            sparklineMarker: true,
          }
        : {}),
    };
    return {
      ...look,
      id: metric.id,
      label: metric.label,
      value: figures.value,
      delta: figures.delta,
      trend: figures.trend,
      deltaTone: figures.deltaTone,
      goodWhen: metric.goodWhen,
      hint: figures.hint ?? (range ? `last ${range.label}` : undefined),
      selected,
      badge: selected ? SELECTED_BADGE : undefined,
    };
  });
}

export function seriesFor(
  series: Record<string, Record<string, ChartDatum[]>>,
  metricId: string | undefined,
  range: string | undefined,
): ChartDatum[] {
  if (metricId === undefined || range === undefined) return [];
  return series[metricId]?.[range] ?? [];
}

function rankValue(cell: DataTableRow[string] | undefined): number {
  if (typeof cell === "number") return cell;
  if (typeof cell === "string") {
    const parsed = Number(cell.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
  }
  return Number.NEGATIVE_INFINITY;
}

/** The top rows behind a metric for one range: ranked by `rankBy` (highest first), then cut to `limit`. */
export function topRows(
  rows: Record<string, Record<string, DataTableRow[]>>,
  metric: KpiBoardMetric | undefined,
  range: string | undefined,
  limit: number,
): DataTableRow[] {
  if (!metric || range === undefined) return [];
  const list = rows[metric.id]?.[range] ?? [];
  const key = metric.rankBy;
  const ranked = key ? [...list].sort((a, b) => rankValue(b[key]) - rankValue(a[key])) : list;
  return ranked.slice(0, Math.max(0, limit));
}

/** The chart extras of a metric for one range, or none. */
export function chartFor(metric: KpiBoardMetric | undefined, range: string | undefined): KpiBoardChart | undefined {
  if (!metric || range === undefined) return undefined;
  return metric.chart?.[range];
}

/** The breakdown card of a metric for one range, or none. */
export function breakdownFor(metric: KpiBoardMetric | undefined, range: string | undefined): KpiBoardBreakdown | undefined {
  if (!metric || range === undefined) return undefined;
  const breakdown = metric.breakdown?.[range];
  return breakdown && breakdown.data.length ? breakdown : undefined;
}

/**
 * Wide axis: about five labels, evenly spaced (every 6 days on 30 days, every 3 weeks on 13), plus
 * the first and the last; a spaced label too close to the last one is dropped. Short axes keep all.
 */
export function spacedLabels(count: number): ((label: string, index: number) => string) | undefined {
  if (count <= 8) return undefined;
  const step = Math.max(1, Math.round(count / 5));
  const last = count - 1;
  return (label, index) =>
    index === 0 || index === last || (index % step === 0 && last - index >= step / 2) ? label : "";
}

/** Narrow axis: three labels, first, middle and last. */
export function threeLabels(count: number): (label: string, index: number) => string {
  const middle = Math.round((count - 1) / 2);
  return (label, index) => (index === 0 || index === middle || index === count - 1 ? label : "");
}
