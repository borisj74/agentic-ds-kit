import { formatValue, type ChartSeries } from "../shared/chartMath";
import type { LineChartStack } from "./LineChart.types";
import { linearPath, smoothPath } from "../shared/curve";

/** One series as a band: where it starts (`lower`) and ends (`upper`) at each label, in axis units. */
export interface StackLayer {
  seriesIndex: number;
  /** The value each band stands for at each label: missing, NaN and negative count as 0. */
  values: number[];
  lower: number[];
  upper: number[];
}

export interface StackResult {
  layers: StackLayer[];
  /** The stacked total per label, from `values` (not scaled in percent mode). */
  totals: number[];
  /** Top of the value axis: the largest total, or 100 in percent mode. */
  max: number;
}

/** A value a band can stand for: finite and zero or more. Missing, NaN and negative values count as 0. */
export function stackValue(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}

/** True when any series has a negative value, which stacking cannot draw. */
export function hasNegative(series: ChartSeries[]): boolean {
  return series.some((entry) => entry.data.some((value) => Number.isFinite(value) && value < 0));
}

/**
 * Stack series bottom to top, the first series at the bottom. `stacked` keeps axis units, so the top
 * edge is the total. `percent` scales every label to 100, so each band is that series' share; a label
 * whose total is 0 has every band at 0.
 */
export function stackLayers(series: ChartSeries[], count: number, mode: Exclude<LineChartStack, "none">): StackResult {
  const values = series.map((entry) => Array.from({ length: count }, (_, index) => stackValue(entry.data[index])));
  const totals = Array.from({ length: count }, (_, index) => values.reduce((sum, row) => sum + row[index], 0));
  const running = new Array<number>(count).fill(0);
  const layers: StackLayer[] = values.map((row, seriesIndex) => {
    const lower = running.slice();
    row.forEach((value, index) => {
      running[index] += value;
    });
    const upper = running.slice();
    if (mode === "percent") {
      const scale = (amount: number, index: number) => (totals[index] > 0 ? (amount / totals[index]) * 100 : 0);
      return { seriesIndex, values: row, lower: lower.map(scale), upper: upper.map(scale) };
    }
    return { seriesIndex, values: row, lower, upper };
  });
  const max = mode === "percent" ? 100 : Math.max(0, ...totals);
  return { layers, totals, max };
}

/** Share of the total, rounded to whole percent; 0 when the total is 0. */
export function sharePercent(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

/** Percent axis and tooltip label: 0%, 50%, 100%. */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

const warned = new Set<string>();

/**
 * Development warnings, once per page: `stack` set on a line chart (where it does nothing), and
 * negative values in a stacked chart (they count as 0).
 */
export function warnStackMisuse(stack: LineChartStack, isArea: boolean, series: ChartSeries[]): void {
  if (process.env.NODE_ENV === "production" || stack === "none") return;
  if (!isArea && !warned.has("line")) {
    warned.add("line");
    console.warn(`[agentic-ds-kit] LineChart stack="${stack}" only applies to variant="area"; it is ignored for variant="line".`);
  }
  if (isArea && !warned.has("negative") && hasNegative(series)) {
    warned.add("negative");
    console.warn('[agentic-ds-kit] LineChart stacks negative values as 0. Use stack="none" for series that can go negative.');
  }
}

/** A signed compact number with a real minus sign, so +1,200 and −1,600 line up: the strip's default format. */
export function formatSigned(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value > 0) return `+${formatValue(value)}`;
  if (value < 0) return `\u2212${formatValue(-value)}`;
  return formatValue(0);
}

/** Index of the last finite value, or -1. */
export function lastFiniteIndex(data: readonly (number | undefined)[]): number {
  for (let index = data.length - 1; index >= 0; index -= 1) {
    const value = data[index];
    if (value !== undefined && Number.isFinite(value)) return index;
  }
  return -1;
}

/** Index runs to draw as one line each. With gap, missing values split the series; otherwise one run over every index. */
export function finiteRuns(data: readonly (number | undefined)[], length: number, gap: boolean): number[][] {
  const all = Array.from({ length }, (_, index) => index);
  if (!gap) return length ? [all] : [];
  const runs: number[][] = [];
  let run: number[] = [];
  for (const index of all) {
    const value = data[index];
    if (value !== undefined && Number.isFinite(value)) {
      run.push(index);
    } else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  return runs;
}

/** Every place a series rises past `threshold`, as fractional label indexes. */
export function crossingsAbove(data: readonly (number | undefined)[], threshold: number): number[] {
  const out: number[] = [];
  for (let index = 1; index < data.length; index += 1) {
    const a = data[index - 1];
    const b = data[index];
    if (a === undefined || b === undefined || !Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (a <= threshold && b > threshold) out.push(index - 1 + (threshold - a) / (b - a));
  }
  return out;
}

/** A pin chip to place: its stem x and its width. */
export type PinBox = { x: number; width: number };

/**
 * Stack pin chips so none overlap: left to right, each takes the lowest level whose chips it clears
 * by `gap`. Returns one level per pin (0 nearest the line), in the input order.
 */
export function pinLevels(boxes: readonly PinBox[], gap: number): number[] {
  const order = boxes.map((box, index) => ({ ...box, index })).sort((a, b) => a.x - b.x);
  const placed: { left: number; right: number; level: number }[] = [];
  const levels = new Array<number>(boxes.length).fill(0);
  for (const box of order) {
    const left = box.x - box.width / 2;
    const right = box.x + box.width / 2;
    let level = 0;
    while (placed.some((p) => p.level === level && left < p.right + gap && right > p.left - gap)) level += 1;
    placed.push({ left, right, level });
    levels[box.index] = level;
  }
  return levels;
}

/**
 * fillBetween geometry: the area under `upper` down to the floor, and a clip of the region above
 * `lower` up to the top. Their overlap is exactly where upper runs above lower.
 */
export function betweenPaths(
  upper: { x: number; y: number }[],
  lower: { x: number; y: number }[],
  top: number,
  bottom: number,
  curve: "smooth" | "linear",
): { area: string; clip: string } | null {
  if (upper.length < 2 || lower.length < 2) return null;
  const draw = (points: { x: number; y: number }[]) => (curve === "linear" ? linearPath(points) : smoothPath(points));
  const upperFirst = upper[0];
  const upperLast = upper[upper.length - 1];
  const lowerFirst = lower[0];
  const lowerLast = lower[lower.length - 1];
  return {
    area: `${draw(upper)} L ${upperLast.x} ${bottom} L ${upperFirst.x} ${bottom} Z`,
    clip: `${draw(lower)} L ${lowerLast.x} ${top} L ${lowerFirst.x} ${top} Z`,
  };
}

/**
 * Spread label centres (px, top to bottom) so neighbours sit at least `gap` apart, keeping them
 * inside `top`..`bottom` where they fit. Returns the new centres in the input order.
 */
export function spreadLabels(centres: number[], gap: number, top: number, bottom: number): number[] {
  const order = centres.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < order.length; i += 1) {
    order[i].y = Math.max(order[i].y, order[i - 1].y + gap);
  }
  // Pushed past the floor: shift the run back up, but never above the top.
  const overflow = order.length ? order[order.length - 1].y - bottom : 0;
  if (overflow > 0) {
    for (let i = order.length - 1; i >= 0; i -= 1) {
      const limit = i === order.length - 1 ? bottom : order[i + 1].y - gap;
      order[i].y = Math.max(Math.min(order[i].y, limit), top);
    }
  }
  const out = new Array<number>(centres.length);
  order.forEach(({ y, index }) => {
    out[index] = y;
  });
  return out;
}

/** First and last label index where `upper` runs above `lower`, or null when it never does. */
export function gapRange(upper: (number | undefined)[], lower: (number | undefined)[], count: number): { from: number; to: number } | null {
  let from = -1;
  let to = -1;
  for (let index = 0; index < count; index += 1) {
    const a = upper[index];
    const b = lower[index];
    if (typeof a === "number" && typeof b === "number" && Number.isFinite(a) && Number.isFinite(b) && a > b) {
      if (from < 0) from = index;
      to = index;
    }
  }
  return from < 0 ? null : { from, to };
}
