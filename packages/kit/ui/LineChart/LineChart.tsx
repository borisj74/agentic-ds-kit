"use client";

import { useId, useMemo, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ChartFrame } from "../shared/ChartFrame";
import frameStyles from "../shared/ChartFrame.module.css";
import motionStyles from "../shared/chartMotion.module.css";
import {
  axisLabels,
  CHART_MARGINS,
  formatAxisTick,
  formatValue,
  linearScale,
  niceTicks,
  normalizeLineInput,
  seriesExtent,
  type ChartSeries,
} from "../shared/chartMath";
import { measureLabel } from "../shared/measureLabel";
import { linearPath, reversedCurveCommands, smoothPath } from "../shared/curve";
import { betweenPaths, crossingsAbove, finiteRuns, formatPercent, formatSigned, gapRange, lastFiniteIndex, pinLevels, sharePercent, spreadLabels, stackLayers, warnStackMisuse, type StackResult } from "./lineChart.logic";
import { useChartSize } from "../shared/useChartSize";
import { useNarrow } from "../shared/useNarrow";
import { mergeRefs } from "../shared/mergeRefs";
import type { LineChartChangeStrip, LineChartFillCallout, LineChartMarker, LineChartMarkTone, LineChartProps, LineChartReference, LineChartSeries, LineChartXBand } from "./LineChart.types";
import styles from "./LineChart.module.css";
import { nisthaAttr } from "../shared/inspect";
import { cx } from "../shared/cx";

export type {
  LineChartProps,
  LineChartVariant,
  LineChartCurve,
  LineChartStack,
  LineChartSeries,
  LineChartReference,
  LineChartReferenceHighlight,
  LineChartChangeStrip,
  LineChartMissing,
  LineChartMarkTone,
  LineChartXBand,
  LineChartAnnotation,
  LineChartAnnotationLayout,
  LineChartFillBetween,
  LineChartMarker,
  LineChartMarkerStep,
  LineChartStepTone,
  LineChartFillCallout,
  LineChartLegend,
} from "./LineChart.types";

/** Space between the plot and the change strip, and the strip's own height. */
const STRIP_GAP = 24;
const STRIP_HEIGHT = 48;
/** Widest change-strip bar. */
const STRIP_BAR_MAX = 12;
/** Strip axis labels sit this far inside its top and bottom, clear of the plot's floor label. */
const STRIP_LABEL_INSET = 4;
/** Pin stems: the shortest stem, the rise per stacked level, and the chip height they clear. */
const PIN_STEM = 40;
const PIN_LEVEL = 30;
const PIN_GAP = 8;
/** Chip padding and border around its text, for placing pins before they render. */
const PIN_CHROME = 18;
/** Chart width (rem) below which annotationLayout "auto" lists the pins under the plot: --grid-breakpoint-sm. */
const PIN_LIST_REM = 40;
/** markers: the band above the plot that holds the step numbers and labels. */
const MARKER_BAND = 32;
/** markers: a step ring's width, the space between rings, and the label's padding. */
const MARKER_STEP = 20;
const MARKER_GAP = 4;
const MARKER_LABEL_CHROME = 8;
/** endLabel: space between the line's end and its label, and the label block's height (label over value). */
const END_LABEL_GAP = 8;
const END_LABEL_HEIGHT = 36;
/** endLabel: the value is set larger than the caption the label is measured in. */
const END_VALUE_SCALE = 1.25;
/** animate: the reveal clip reaches past the plot by a dot's radius, so end dots are not cut. */
const REVEAL_PAD = 8;


/** True when a value is past the reference line on the highlighted side. */
export function pastReference(value: number | undefined, reference: LineChartReference | undefined): boolean {
  if (!reference?.highlight || value === undefined || !Number.isFinite(value) || !Number.isFinite(reference.value)) return false;
  return reference.highlight === "above" ? value > reference.value : value < reference.value;
}

/** The band's label indexes, in order and inside the axis. */
function bandRange(band: LineChartXBand, count: number): { from: number; to: number } {
  const clamp = (value: number) => Math.min(Math.max(Math.round(value), 0), count - 1);
  const a = clamp(band.from);
  const b = clamp(band.to);
  return { from: Math.min(a, b), to: Math.max(a, b) };
}

const isDashed = (entry: ChartSeries) => Boolean((entry as LineChartSeries).dashed);

type Point = { x: number; y: number };

type LineGeom = ChartSeries & {
  dashed: boolean;
  /** False where a value is missing and missing="gap": no dot or hover point there. */
  present: boolean[];
  seriesIndex: number;
  points: Point[];
  linePath: string;
  areaPath: string;
};

type TickMark = {
  value: number;
  label: string;
  x: number;
  y: number;
  gridX1: number;
  gridX2: number;
  gridY1: number;
  gridY2: number;
};

type CategoryLabel = { index: number; label: string; x: number; y: number };

type StripBar = { index: number; x: number; y: number; width: number; height: number };

type StripGeom = {
  top: number;
  bottom: number;
  zeroY: number;
  bars: StripBar[];
  upperLabel: string;
  lowerLabel: string;
};

type SampleHit = {
  index: number;
  label: string;
  x: number;
  hitX: number;
  hitWidth: number;
};

const EMPTY_LAYOUT = {
  stacked: null as StackResult | null,
  lines: [] as LineGeom[],
  ticks: [] as TickMark[],
  categoryLabels: [] as CategoryLabel[],
  samples: [] as SampleHit[],
  plotLeft: 0,
  plotRight: 0,
  plotTop: 0,
  plotBottom: 0,
  referenceY: null as number | null,
  strip: null as StripGeom | null,
  xScale: ((value: number) => value) as (value: number) => number,
  yScale: ((value: number) => value) as (value: number) => number,
};

function ChartTable({
  labels,
  series,
  totals,
  reference,
  strip,
  gap = false,
  bands = [],
  fill,
  marks = [],
}: {
  /** markers, read in the caption. */
  marks?: string[];
  labels: string[];
  series: ChartSeries[];
  totals?: number[];
  reference?: LineChartReference;
  strip?: LineChartChangeStrip;
  /** missing="gap": a missing value reads as a dash, not 0. */
  gap?: boolean;
  /** Labelled x bands, read in the caption. */
  bands?: { from: number; to: number; label: string }[];
  /** fillBetween, read in the caption. */
  fill?: { label: string; upper: string; lower: string };
}) {
  const formatStrip = strip?.format ?? formatSigned;
  const notes = [
    reference ? `${reference.label}: ${formatValue(reference.value)}` : null,
    ...bands.map((band) => `${band.label}: ${labels[band.from]} to ${labels[band.to]}`),
    fill ? `${fill.label}: where ${fill.upper} is above ${fill.lower}` : null,
    ...marks,
  ].filter(Boolean);
  return (
    <div className={frameStyles.tableScroll}>
      <table className={frameStyles.table}>
        {notes.length ? <caption className={styles.tableCaption}>{notes.join(". ")}</caption> : null}
        <thead>
          <tr>
            <th scope="col">Label</th>
            {series.map((entry, seriesIndex) => (
              <th key={seriesIndex} scope="col">
                {entry.label}
              </th>
            ))}
            {totals ? <th scope="col">Total</th> : null}
            {strip ? <th scope="col">{strip.label}</th> : null}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, index) => (
            <tr key={index}>
              <th scope="row">{label}</th>
              {series.map((entry, seriesIndex) => (
                <td key={seriesIndex}>{gap && !Number.isFinite(entry.data[index]) ? "—" : formatValue(entry.data[index] ?? 0)}</td>
              ))}
              {totals ? <td>{formatValue(totals[index] ?? 0)}</td> : null}
              {strip ? (
                <td>{Number.isFinite(strip.data[index]) ? formatStrip(strip.data[index]) : "—"}</td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Legend({
  series,
  active,
  onActivate,
  onClear,
  topFirst = false,
  strip,
  fill,
  values,
}: {
  /** endLabel series on a narrow chart: the last value after the label, by series position. */
  values?: (string | undefined)[];
  strip?: { label: string; color: string };
  /** fillBetween: a static area swatch after the series. */
  fill?: { label: string; color: string };
  series: ChartSeries[];
  active: number | null;
  onActivate: (seriesIndex: number) => void;
  onClear: () => void;
  /** Stacked bands list the top layer first, matching what the chart shows. */
  topFirst?: boolean;
}) {
  const order = series.map((_, seriesIndex) => seriesIndex);
  if (topFirst) order.reverse();
  return (
    <ul className={`${frameStyles.legend} ${frameStyles.legendInteractive}`}>
      {order.map((seriesIndex) => {
        const entry = series[seriesIndex];
        if (!entry.label.trim()) return null;
        const dimmed = active !== null && active !== seriesIndex;
        return (
          <li key={seriesIndex}>
            <button
              type="button"
              className={`${frameStyles.legendItem} ${frameStyles.legendButton}${dimmed ? ` ${frameStyles.legendItemDimmed}` : ""}`}
              onMouseEnter={() => onActivate(seriesIndex)}
              onMouseLeave={onClear}
              onFocus={() => onActivate(seriesIndex)}
              onBlur={onClear}
            >
              <span
                className={`${frameStyles.legendSwatch} ${frameStyles.legendSwatchLine}${isDashed(entry) ? ` ${styles.swatchDashed}` : ""}`}
                style={isDashed(entry) ? { color: entry.color } : { background: entry.color }}
                aria-hidden
              />
              <span>{entry.label}</span>
              {values?.[seriesIndex] ? <span className={styles.legendValue}>{values[seriesIndex]}</span> : null}
            </button>
          </li>
        );
      })}
      {strip ? (
        <li>
          <span className={`${frameStyles.legendItem} ${frameStyles.legendButton} ${styles.legendStatic}`}>
            <span className={`${frameStyles.legendSwatch} ${styles.swatchBar}`} style={{ background: strip.color }} aria-hidden />
            <span>{strip.label}</span>
          </span>
        </li>
      ) : null}
      {fill ? (
        <li>
          <span className={`${frameStyles.legendItem} ${frameStyles.legendButton} ${styles.legendStatic}`}>
            <span className={`${frameStyles.legendSwatch} ${styles.swatchFill}`} style={{ color: fill.color }} aria-hidden />
            <span>{fill.label}</span>
          </span>
        </li>
      ) : null}
    </ul>
  );
}

function nearestIndex(x: number, samples: SampleHit[]) {
  let best = 0;
  let bestDist = Infinity;
  samples.forEach((sample) => {
    const dist = Math.abs(sample.x - x);
    if (dist < bestDist) {
      bestDist = dist;
      best = sample.index;
    }
  });
  return best;
}


export function LineChart({
  data,
  labels: labelsProp,
  series: seriesProp,
  title,
  finding,
  description,
  variant = "area",
  stack = "none",
  curve = "smooth",
  height = 240,
  showGrid = true,
  showTable = true,
  includeZero = false,
  emptyLabel = "No data for this range",
  isLoading = false,
  tickInterval,
  formatLabel,
  animate = false,
  referenceLine,
  highlightLast = false,
  changeStrip,
  error,
  onRetry,
  tooltipNote,
  missing = "zero",
  xBand,
  xBands,
  fillBetween,
  annotations,
  annotationLayout = "pins",
  markers,
  legend = "auto",
  gridValues,
  className,
  ref: rootRef,
  ...rest
}: LineChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const { ref: sizeRef, width } = useChartSize(height);
  const { ref: narrowRef, narrow } = useNarrow<HTMLDivElement>(PIN_LIST_REM);
  const ref = useMemo(() => mergeRefs<HTMLDivElement>(sizeRef, narrowRef), [sizeRef, narrowRef]);
  const chartId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gridMaskId = `linechart-grid-${chartId}`;
  const plotClipId = `linechart-clip-${chartId}`;
  const revealClipId = `linechart-reveal-${chartId}`;
  const areaFillId = (seriesIndex: number) => `linechart-area-${chartId}-${seriesIndex}`;

  const { labels, series } = useMemo(
    () => normalizeLineInput({ data, labels: labelsProp, series: seriesProp }),
    [data, labelsProp, seriesProp],
  );

  const hasValues = series.some((entry) => entry.data.some((value) => Number.isFinite(value)));
  const isEmpty = !labels.length || !series.length || !hasValues;
  const isArea = variant === "area";
  const isStacked = isArea && stack !== "none";
  const isPercent = isStacked && stack === "percent";
  warnStackMisuse(stack, isArea, series);
  const strip = changeStrip && changeStrip.data.some((value) => Number.isFinite(value)) ? changeStrip : undefined;
  const formatStrip = strip?.format ?? formatSigned;
  // The strip and the latest-value dot take the first solid series' colour.
  const accentColor = series.find((entry) => !isDashed(entry))?.color ?? series[0]?.color ?? "var(--chart-1)";
  const svgHeight = strip ? height + STRIP_GAP + STRIP_HEIGHT : height;
  const gapMissing = missing === "gap" && !isStacked;
  const showLegend = series.filter((entry) => entry.label.trim().length > 0).length >= 2 || Boolean(strip);
  const markersOn = Boolean(markers?.length) && !isStacked;

  const layout = useMemo(() => {
    if (isEmpty || width <= 0) return EMPTY_LAYOUT;

    // endLabel: the widest label or value sets the room kept right of the plot.
    // Narrow charts drop end labels: their values join the legend instead.
    const endLabelWidth = isStacked || narrow
      ? 0
      : series.reduce((widest, entry) => {
          if (!(entry as LineChartSeries).endLabel) return widest;
          const index = lastFiniteIndex(entry.data);
          const value = index >= 0 ? formatValue(entry.data[index]) : "";
          const labelWidth = measureLabel(entry.label) ?? entry.label.length * 7;
          const valueWidth = (measureLabel(value) ?? value.length * 7) * END_VALUE_SCALE;
          return Math.max(widest, labelWidth, valueWidth);
        }, 0);
    const plotLeft = CHART_MARGINS.left;
    const plotRight = width - CHART_MARGINS.right - (endLabelWidth > 0 ? Math.ceil(endLabelWidth) + END_LABEL_GAP : 0);
    const plotTop = CHART_MARGINS.top + (markersOn ? MARKER_BAND : 0);
    const plotBottom = height - CHART_MARGINS.bottom;

    // About one value label per 40px of plot (2 to 4): quiet guides, and short charts don't stack labels.
    const tickCount = Math.max(2, Math.min(4, Math.floor((plotBottom - plotTop) / 40) + 1));
    // Stacked: the axis runs from 0 to the largest total (or 0–100% in percent mode).
    const stacked = isStacked ? stackLayers(series, labels.length, isPercent ? "percent" : "stacked") : null;
    const [dataMin, dataMax] = stacked ? [0, stacked.max || 1] : seriesExtent(series, { includeZero });
    // The reference line always sits inside the plot.
    const refValue = referenceLine && Number.isFinite(referenceLine.value) && !isPercent ? referenceLine.value : null;
    const rawMin = refValue === null ? dataMin : Math.min(dataMin, refValue);
    const rawMax = refValue === null ? dataMax : Math.max(dataMax, refValue);
    const { ticks, min, max } = niceTicks(rawMin, rawMax, tickCount);
    const yScale = linearScale([min, max], [plotBottom, plotTop]);
    const xScale = linearScale([0, Math.max(labels.length - 1, 1)], [plotLeft, plotRight]);
    const draw = (points: Point[]) => (curve === "linear" ? linearPath(points) : smoothPath(points));

    const lines: LineGeom[] = stacked
      ? stacked.layers.map((layer) => {
          // Each band runs along its own top edge, then back along the band below (or the floor), so
          // neighbouring bands share one edge with no gap.
          const points = labels.map((_, index) => ({ x: xScale(index), y: yScale(layer.upper[index]) }));
          const below = labels.map((_, index) => ({ x: xScale(index), y: yScale(layer.lower[index]) }));
          const linePath = draw(points);
          const last = below[below.length - 1];
          const back = layer.seriesIndex === 0
            ? `L ${last?.x ?? plotRight} ${yScale(0)} L ${below[0]?.x ?? plotLeft} ${yScale(0)}`
            : `L ${last?.x ?? plotRight} ${last?.y ?? plotBottom} ${reversedCurveCommands(below, curve === "linear" ? "linear" : "smooth")}`;
          const entry = series[layer.seriesIndex];
          return { ...entry, dashed: false, present: points.map(() => true), seriesIndex: layer.seriesIndex, points, linePath, areaPath: `${linePath} ${back} Z` };
        })
      : series.map((entry, seriesIndex) => {
          const points = labels.map((_, index) => ({
            x: xScale(index),
            y: yScale(entry.data[index] ?? 0),
          }));
          // missing="gap": each run of real values is its own line (and area), so a series can stop or start mid-range.
          const runs = finiteRuns(entry.data, labels.length, gapMissing);
          const present = labels.map((_, index) => !gapMissing || Number.isFinite(entry.data[index]));
          const runPaths = runs.map((run) => draw(run.map((index) => points[index])));
          const linePath = runPaths.join(" ");
          const dashed = isDashed(entry);
          const areaPath = isArea && !dashed
            ? runs
                .map((run, r) => `${runPaths[r]} L ${points[run[run.length - 1]].x} ${plotBottom} L ${points[run[0]].x} ${plotBottom} Z`)
                .join(" ")
            : "";
          return { ...entry, dashed, present, seriesIndex, points, linePath, areaPath };
        });

    // Change strip: its own symmetric scale around zero, between the plot and the axis labels.
    let stripGeom: StripGeom | null = null;
    if (strip) {
      const top = plotBottom + STRIP_GAP;
      const bottom = top + STRIP_HEIGHT;
      const peak = strip.data.reduce((max, value) => (Number.isFinite(value) ? Math.max(max, Math.abs(value)) : max), 0) || 1;
      const extent = niceTicks(-peak, peak, 3);
      const reach = Math.max(Math.abs(extent.min), Math.abs(extent.max)) || 1;
      const stripScale = linearScale([-reach, reach], [bottom, top]);
      const zeroY = stripScale(0);
      const spacing = labels.length > 1 ? xScale(1) - xScale(0) : plotRight - plotLeft;
      const barWidth = Math.max(1, Math.min(STRIP_BAR_MAX, spacing * 0.6));
      const bars: StripBar[] = [];
      labels.forEach((_, index) => {
        const value = strip.data[index];
        if (value === undefined || !Number.isFinite(value) || value === 0) return;
        const end = stripScale(value);
        bars.push({ index, x: xScale(index) - barWidth / 2, y: Math.min(zeroY, end), width: barWidth, height: Math.abs(end - zeroY) });
      });
      stripGeom = { top, bottom, zeroY, bars, upperLabel: formatStrip(reach), lowerLabel: formatStrip(-reach) };
    }
    const labelsY = (stripGeom ? stripGeom.bottom : plotBottom) + 18;

    const categoryLabels: CategoryLabel[] = axisLabels(labels, {
      spacing: labels.length > 1 ? xScale(1) - xScale(0) : plotRight - plotLeft,
      tickInterval,
      formatLabel,
      measure: measureLabel,
    }).map(({ index, label }) => ({
      index,
      label,
      x: xScale(index),
      y: labelsY,
    }));

    // gridValues: only the asked values inside the axis range get a gridline and label.
    const shownTicks = gridValues?.length ? gridValues.filter((value) => Number.isFinite(value) && value >= min && value <= max) : ticks;
    const tickMarks: TickMark[] = shownTicks.map((tick) => ({
      value: tick,
      label: isPercent ? formatPercent(tick) : formatAxisTick(tick),
      x: plotLeft - 8,
      y: yScale(tick),
      gridX1: plotLeft,
      gridX2: plotRight,
      gridY1: yScale(tick),
      gridY2: yScale(tick),
    }));

    const samples: SampleHit[] = labels.map((label, index) => {
      const x = xScale(index);
      const prev = index === 0 ? plotLeft : (xScale(index - 1) + x) / 2;
      const next = index === labels.length - 1 ? plotRight : (x + xScale(index + 1)) / 2;
      return { index, label, x, hitX: prev, hitWidth: Math.max(next - prev, 1) };
    });

    const referenceY = refValue === null ? null : yScale(refValue);

    return { stacked, lines, ticks: tickMarks, categoryLabels, samples, plotLeft, plotRight, plotTop, plotBottom, referenceY, strip: stripGeom, xScale, yScale };
  }, [curve, formatLabel, formatStrip, gapMissing, gridValues, height, includeZero, isArea, isEmpty, isPercent, isStacked, labels, markersOn, narrow, referenceLine, series, strip, tickInterval, width]);

  // The plot's interactive height: down to the strip's floor when there is one.
  const hitBottom = layout.strip ? layout.strip.bottom : layout.plotBottom;

  // Latest value: the last finite point of the first solid series. Not on stacked bands.
  const lastLine = highlightLast && !isStacked ? layout.lines.find((line) => !line.dashed) : undefined;
  const lastIndex = lastLine ? lastFiniteIndex(lastLine.data) : -1;
  const lastPoint = lastLine && lastIndex >= 0 ? lastLine.points[lastIndex] : undefined;

  // Accent dots: solid series only, never on stacked bands (their edges are running totals).
  const highlightOn = Boolean(referenceLine?.highlight) && !isStacked && layout.referenceY !== null;
  const highlightPoints = highlightOn
    ? layout.lines.flatMap((line) =>
        line.dashed
          ? []
          : line.points
              .map((point, index) => ({ point, index, seriesIndex: line.seriesIndex }))
              .filter(({ index }) => pastReference(line.data[index], referenceLine)),
      )
    : [];

  // x bands: shaded stretches of label indexes behind the lines (xBand first, then xBands).
  const bandList = [xBand, ...(xBands ?? [])].filter((entry): entry is LineChartXBand => Boolean(entry));
  const bands = labels.length && width > 0 && !isEmpty
    ? bandList.map((entry) => ({ ...bandRange(entry, labels.length), label: entry.label, tone: (entry.tone ?? "neutral") as LineChartMarkTone }))
    : [];
  const dangerStarts = new Set(bands.filter((entry) => entry.tone === "danger").map((entry) => entry.from));

  // fillBetween: the stretch where `upper` is above `lower`, clipped to the region above `lower`.
  const fillOn = Boolean(
    fillBetween && !isStacked && fillBetween.upper !== fillBetween.lower && series[fillBetween.upper] && series[fillBetween.lower],
  );
  const fillUpper = fillOn && fillBetween ? series[fillBetween.upper] : undefined;
  const fillLower = fillOn && fillBetween ? series[fillBetween.lower] : undefined;
  const fillUpperLine = fillOn && fillBetween ? layout.lines[fillBetween.upper] : undefined;
  const fillLowerLine = fillOn && fillBetween ? layout.lines[fillBetween.lower] : undefined;
  const fillPaths = fillUpperLine && fillLowerLine
    ? betweenPaths(fillUpperLine.points, fillLowerLine.points, layout.plotTop, layout.plotBottom, curve)
    : null;
  const fillValueAt = (index: number) => {
    if (!fillUpper || !fillLower) return null;
    const diff = (fillUpper.data[index] ?? NaN) - (fillLower.data[index] ?? NaN);
    return Number.isFinite(diff) && diff > 0 ? diff : null;
  };
  const listPins = annotationLayout === "auto" && narrow;
  // Stacked bands keep their own draw; every other line reveals under one clip.
  const revealOn = animate && !isStacked && width > 0;

  // Past the reference: lines turn danger above it, with a ring where each one crosses.
  const overOn = referenceLine?.overTone === "danger" && !isStacked && layout.referenceY !== null;
  const crossRings = overOn && referenceLine
    ? layout.lines.flatMap((line) =>
        crossingsAbove(line.data, referenceLine.value).map((at) => ({ seriesIndex: line.seriesIndex, x: layout.xScale(at), y: layout.referenceY ?? 0 })),
      )
    : [];

  // Pins: a ring on the point, a stem, and a chip stacked clear of its neighbours.
  const firstSolid = Math.max(0, layout.lines.findIndex((line) => !line.dashed));
  const pinBase = !isStacked && width > 0 && annotations?.length
    ? annotations.flatMap((pin) => {
        const line = layout.lines[pin.series ?? firstSolid];
        const value = line?.data[pin.index];
        const point = line?.points[pin.index];
        if (!line || !point || value === undefined || !Number.isFinite(value)) return [];
        const text = pin.value ? `${pin.label} ${pin.value}` : pin.label;
        const chipWidth = (measureLabel(text) ?? text.length * 7) + PIN_CHROME;
        return [{ pin, point, chipWidth, seriesIndex: line.seriesIndex }];
      })
    : [];
  const levels = pinLevels(pinBase.map(({ point, chipWidth }) => ({ x: point.x, width: chipWidth })), PIN_GAP);
  const pins = pinBase.map((entry, i) => {
    const chipBottom = entry.point.y - PIN_STEM - levels[i] * PIN_LEVEL;
    const left = Math.min(Math.max(entry.point.x - entry.chipWidth / 2, layout.plotLeft), Math.max(layout.plotRight - entry.chipWidth, layout.plotLeft));
    return { ...entry, chipBottom, left, tone: entry.pin.tone ?? "neutral" };
  });

  // End tags: a dot and a chip on the last real value of each series that asks for one.
  const endTags = isStacked
    ? []
    : layout.lines.flatMap((line) => {
        const tag = (line as LineGeom & LineChartSeries).endTag;
        if (!tag) return [];
        const index = lastFiniteIndex(line.data);
        const point = line.points[index];
        if (index < 0 || !point) return [];
        const value = line.data[index];
        const over = overOn && referenceLine ? value > referenceLine.value : false;
        const text = typeof tag === "string" ? tag : `${labels[index]} · ${formatValue(value)}`;
        return [{ seriesIndex: line.seriesIndex, point, text, dashed: line.dashed, over, color: line.color, nearEnd: point.x > width * 0.7 }];
      });

  // End labels: the series label over its last value, right of the plot, spread so none overlap.
  const endLabelBase = isStacked || narrow
    ? []
    : layout.lines.flatMap((line) => {
        if (!(line as LineGeom & LineChartSeries).endLabel) return [];
        const index = lastFiniteIndex(line.data);
        const point = line.points[index];
        if (index < 0 || !point) return [];
        return [{ seriesIndex: line.seriesIndex, point, label: line.label, value: formatValue(line.data[index]), color: line.color }];
      });
  const endLabelCentres = spreadLabels(
    endLabelBase.map((entry) => entry.point.y),
    END_LABEL_HEIGHT,
    layout.plotTop + END_LABEL_HEIGHT / 2,
    layout.plotBottom,
  );
  const endLabels = endLabelBase.map((entry, i) => ({ ...entry, centre: endLabelCentres[i] }));

  // Markers: a dotted guide per key moment; numbers and label sit in the band above the plot.
  const markerList = markersOn && width > 0 && labels.length
    ? (markers ?? []).flatMap((marker) => {
        if (!Number.isFinite(marker.index) || marker.index < 0 || marker.index > labels.length - 1 || !marker.steps.length) return [];
        const x = layout.xScale(Math.round(marker.index));
        // Past two thirds of the plot the label goes before the numbers, so it stays inside.
        const end = x > layout.plotLeft + (layout.plotRight - layout.plotLeft) * (2 / 3);
        const showLabel = Boolean(marker.label) && !narrow;
        const labelWidth = showLabel && marker.label ? (measureLabel(marker.label) ?? marker.label.length * 7) + MARKER_LABEL_CHROME : 0;
        const groupWidth = marker.steps.length * MARKER_STEP + (marker.steps.length - 1) * MARKER_GAP + (showLabel ? MARKER_GAP + labelWidth : 0);
        // The first number sits on the guide (the last one near the end), so the group starts here.
        const left = end ? x + MARKER_STEP / 2 - groupWidth : x - MARKER_STEP / 2;
        return [{ marker, x, end, showLabel, groupWidth, left }];
      })
    : [];
  // Groups that would touch the next one move left, never past the chart's left edge.
  [...markerList].sort((a, b) => b.x - a.x).forEach((entry, i, byRight) => {
    const next = byRight[i - 1];
    if (next && entry.left + entry.groupWidth + MARKER_GAP > next.left) {
      entry.left = Math.max(next.left - MARKER_GAP - entry.groupWidth, 0);
    }
  });
  const markerText = (marker: LineChartMarker) =>
    [marker.steps.map((step) => step.n).join(" "), marker.label].filter(Boolean).join(" ");

  // fillBetween callout: centred on the stretch where the band shows, between the two lines.
  const fillStretch = fillOn && fillUpper && fillLower ? gapRange(fillUpper.data, fillLower.data, labels.length) : null;
  const callout: LineChartFillCallout | undefined = fillOn && width > 0 ? fillBetween?.callout : undefined;
  const calloutAt = callout && fillStretch && fillUpperLine && fillLowerLine
    ? (() => {
        const mid = (fillStretch.from + fillStretch.to) / 2;
        const near = Math.round(mid);
        const upperY = fillUpperLine.points[near]?.y ?? layout.plotTop;
        const lowerY = fillLowerLine.points[near]?.y ?? layout.plotBottom;
        return { x: layout.xScale(mid), y: (upperY + lowerY) / 2 };
      })()
    : null;
  const fillCaution = fillBetween?.tone === "caution";
  const legendShown = legend === "none" ? false : legend === "narrow" ? narrow : true;
  const legendNode = legendShown && (showLegend || fillOn) ? (
    <Legend
      series={series}
      active={highlighted}
      onActivate={setHighlighted}
      onClear={() => setHighlighted(null)}
      topFirst={isStacked}
      strip={strip ? { label: strip.label, color: accentColor } : undefined}
      // A callout labels the gap in the plot itself, so the legend leaves it out.
      fill={fillOn && fillBetween && fillUpper && !fillBetween.callout ? { label: fillBetween.label, color: fillCaution ? "var(--status-warning)" : (fillUpper.color ?? accentColor) } : undefined}
      values={narrow ? layout.lines.map((line) => {
        if (!(line as LineGeom & LineChartSeries).endLabel) return undefined;
        const index = lastFiniteIndex(line.data);
        return index >= 0 ? formatValue(line.data[index]) : undefined;
      }) : undefined}
    />
  ) : undefined;

  const visibleLines = highlighted !== null
    ? layout.lines.filter((line) => line.seriesIndex === highlighted)
    : layout.lines;
  const activeSample = activeIndex !== null ? (layout.samples[activeIndex] ?? null) : null;
  // Lowest value tick: its gridline sits on the plot floor, under the bottom of every area.
  const floorTick = layout.ticks.reduce<TickMark | null>(
    (lowest, tick) => (lowest === null || tick.value < lowest.value ? tick : lowest),
    null,
  );
  const flipTooltip = Boolean(activeSample && width > 0 && activeSample.x > width * 0.6);

  // Entrance: lines draw in left to right (series slightly staggered), area fills fade in after.
  const lastSeries = Math.max(layout.lines.length - 1, 1);
  const seriesMotion = (seriesIndex: number): CSSProperties | undefined =>
    animate ? ({ "--chart-stagger": seriesIndex / lastSeries } as CSSProperties) : undefined;

  const handlePlotPointer = (event: ReactPointerEvent<SVGRectElement>) => {
    if (!layout.samples.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const plotWidth = layout.plotRight - layout.plotLeft;
    if (plotWidth <= 0 || rect.width <= 0) return;
    const x = layout.plotLeft + ((event.clientX - rect.left) / rect.width) * plotWidth;
    setActiveIndex(nearestIndex(x, layout.samples));
  };

  const clearSample = () => setActiveIndex(null);

  // Stacked totals for the table, tooltip and accessible names, from the raw values (missing as 0).
  const stackTotals = isStacked
    ? (layout.stacked?.totals ?? stackLayers(series, labels.length, "stacked").totals)
    : undefined;
  const stackValueAt = (seriesIndex: number, index: number) =>
    layout.stacked?.layers[seriesIndex]?.values[index] ?? 0;
  // Stacked charts read top layer first, the way the bands sit.
  const readingOrder = isStacked ? [...visibleLines].reverse() : visibleLines;
  const sampleLabel = (index: number, label: string) => {
    if (!isStacked) {
      const past = (entry: ChartSeries) =>
        highlightOn && !isDashed(entry) && pastReference(entry.data[index], referenceLine)
          ? ` (${referenceLine?.highlight} ${referenceLine?.label})`
          : "";
      const stripPart = strip ? `, ${strip.label} ${Number.isFinite(strip.data[index]) ? formatStrip(strip.data[index]) : "no value"}` : "";
      const valueText = (entry: ChartSeries) =>
        gapMissing && !Number.isFinite(entry.data[index]) ? "no value" : formatValue(entry.data[index] ?? 0);
      const pinPart = pins
        .filter(({ pin }) => pin.index === index)
        .map(({ pin }) => `, ${pin.value ? `${pin.label} ${pin.value}` : pin.label}`)
        .join("");
      const markerPart = markerList
        .filter(({ marker }) => Math.round(marker.index) === index)
        .map(({ marker }) => `, ${markerText(marker)}`)
        .join("");
      const bandPart = bands
        .filter((entry) => entry.label && index >= entry.from && index <= entry.to)
        .map((entry) => ` (${entry.label})`)
        .join("");
      const gain = fillOn && fillBetween ? fillValueAt(index) : null;
      const fillPart = gain !== null && fillBetween ? `, ${fillBetween.label} ${formatValue(gain)}` : "";
      return `${label}${bandPart}: ${series.map((entry) => `${entry.label} ${valueText(entry)}${past(entry)}`).join(", ")}${fillPart}${stripPart}${pinPart}${markerPart}`;
    }
    const total = stackTotals?.[index] ?? 0;
    const parts = [...series.keys()].reverse().map((seriesIndex) => {
      const value = stackValueAt(seriesIndex, index);
      return `${series[seriesIndex].label} ${formatValue(value)}${isPercent ? ` (${sharePercent(value, total)}%)` : ""}`;
    });
    return `${label}: ${parts.join(", ")}, Total ${formatValue(total)}`;
  };

  return (
    <ChartFrame
      {...rest} {...nisthaAttr("linechart", rest)}
      ref={rootRef}
      title={title}
      finding={finding}
      description={description}
      legend={legend === "narrow" ? undefined : legendNode}
      table={showTable ? (
        <ChartTable labels={labels} series={series} totals={stackTotals} reference={referenceLine && Number.isFinite(referenceLine.value) && !isPercent ? referenceLine : undefined} strip={strip} gap={gapMissing} bands={bands.flatMap((entry) => (entry.label ? [{ from: entry.from, to: entry.to, label: entry.label }] : []))} fill={fillOn && fillBetween && fillUpper && fillLower ? { label: fillBetween.label, upper: fillUpper.label, lower: fillLower.label } : undefined} marks={markersOn ? (markers ?? []).filter((marker) => labels[Math.round(marker.index)] !== undefined).map((marker) => `${markerText(marker)} at ${labels[Math.round(marker.index)]}`) : undefined} />
      ) : undefined}
      isEmpty={isEmpty}
      emptyLabel={emptyLabel}
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      className={className}
    >
      <div ref={ref} className={styles.plot}>
        <svg
          className={styles.chart}
          width={width || "100%"}
          height={svgHeight}
          // Focusable points inside: a named group, not role="img" (which hides its children).
          role={layout.samples.length > 0 ? "group" : "img"}
          aria-label={title}
        >
          {width > 0 ? (
            // Lines and fills stop at the plot's left and right edges, like the gridlines: a 2px line's square
            // end would otherwise reach 1px past them. Open above and below, so the top line keeps its width.
            <defs>
              <clipPath id={plotClipId} clipPathUnits="userSpaceOnUse">
                <rect
                  x={layout.plotLeft}
                  y={-height}
                  width={Math.max(layout.plotRight - layout.plotLeft, 1)}
                  height={height * 3}
                />
              </clipPath>
              {revealOn ? (
                // animate: lines, fills and the fillBetween band are revealed left to right by a
                // growing clip (dashed lines included, which a stroke draw cannot do).
                <clipPath id={revealClipId} clipPathUnits="userSpaceOnUse">
                  <rect
                    className={motionStyles.reveal}
                    x={layout.plotLeft - REVEAL_PAD}
                    y={-svgHeight}
                    width={Math.max(layout.plotRight - layout.plotLeft, 1) + REVEAL_PAD * 2}
                    height={svgHeight * 3}
                  />
                </clipPath>
              ) : null}
              {overOn ? (
                <>
                  <clipPath id={`${plotClipId}-below`} clipPathUnits="userSpaceOnUse">
                    <rect x={0} y={layout.referenceY ?? 0} width={width} height={svgHeight} />
                  </clipPath>
                  <clipPath id={`${plotClipId}-above`} clipPathUnits="userSpaceOnUse">
                    <rect x={0} y={-height} width={width} height={height + (layout.referenceY ?? 0)} />
                  </clipPath>
                </>
              ) : null}
            </defs>
          ) : null}
          {isArea && width > 0 ? (
            // Area fill: the series colour fades from the top of each area down to the baseline.
            <defs>
              {layout.lines.map((line) => (
                <linearGradient key={line.seriesIndex} id={areaFillId(line.seriesIndex)} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" className={isStacked ? styles.bandStopTop : styles.areaStopTop} style={{ stopColor: line.color }} />
                  <stop offset="1" className={isStacked ? styles.bandStopBottom : styles.areaStopBottom} style={{ stopColor: line.color }} />
                </linearGradient>
              ))}
            </defs>
          ) : null}
          {showGrid && isArea && width > 0 ? (
            <defs>
              <mask id={gridMaskId} maskUnits="userSpaceOnUse">
                <rect
                  x={layout.plotLeft}
                  y={layout.plotTop}
                  width={Math.max(layout.plotRight - layout.plotLeft, 1)}
                  height={Math.max(layout.plotBottom - layout.plotTop, 1)}
                  fill="white"
                />
                {layout.lines.map((line) =>
                  line.areaPath ? (
                    <path
                      key={`grid-mask-${line.seriesIndex}`}
                      className={animate && !revealOn ? motionStyles.fadeAfter : undefined}
                      style={seriesMotion(line.seriesIndex)}
                      d={line.areaPath}
                      fill="black"
                    />
                  ) : null,
                )}
              </mask>
            </defs>
          ) : null}
          {showGrid ? (
            <>
              <g mask={isArea && width > 0 ? `url(#${gridMaskId})` : undefined}>
                {layout.ticks.map((tick) =>
                  isArea && tick.value === floorTick?.value ? null : (
                    <line
                      key={tick.value}
                      x1={tick.gridX1}
                      x2={tick.gridX2}
                      y1={Math.round(tick.gridY1) + 0.5}
                      y2={Math.round(tick.gridY1) + 0.5}
                      className={`${styles.grid}${tick.value === 0 ? ` ${styles.gridBaseline}` : ""}`}
                      vectorEffect="non-scaling-stroke"
                    />
                  ),
                )}
              </g>
              {/* The bottom gridline is the floor the area fades onto: keep it out of the mask so it shows. */}
              {isArea && floorTick ? (
                <line
                  x1={floorTick.gridX1}
                  x2={floorTick.gridX2}
                  y1={Math.round(floorTick.gridY1) + 0.5}
                  y2={Math.round(floorTick.gridY1) + 0.5}
                  className={`${styles.grid}${floorTick.value === 0 ? ` ${styles.gridBaseline}` : ""}`}
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </>
          ) : null}
          {width > 0 && showGrid && gridValues?.length ? (
            // gridValues: the floor keeps a rule even when no asked value sits on it.
            <line
              className={styles.grid}
              x1={layout.plotLeft}
              x2={layout.plotRight}
              y1={Math.round(layout.plotBottom) + 0.5}
              y2={Math.round(layout.plotBottom) + 0.5}
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
          {width > 0 && !showGrid ? (
            <>
              <line
                className={styles.axis}
                x1={layout.plotLeft}
                x2={layout.plotRight}
                y1={layout.plotBottom}
                y2={layout.plotBottom}
              />
            </>
          ) : null}
          {bands.map((entry, bandIndex) => (
            <g key={`band-${bandIndex}`} className={cx(styles.xBand, entry.tone === "danger" && styles.xBandDanger)} aria-hidden>
              <rect
                x={layout.xScale(entry.from)}
                y={layout.plotTop}
                width={Math.max(layout.xScale(entry.to) - layout.xScale(entry.from), 1)}
                height={Math.max(layout.plotBottom - layout.plotTop, 1)}
              />
              {entry.label ? (
                <text className={styles.xBandLabel} x={layout.xScale(entry.from) + 8} y={layout.plotTop + 8} dominantBaseline="hanging">
                  {entry.label}
                </text>
              ) : null}
            </g>
          ))}
          {fillPaths && fillUpper ? (
            <>
              <defs>
                <clipPath id={`${plotClipId}-between`} clipPathUnits="userSpaceOnUse">
                  <path d={fillPaths.clip} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${plotClipId})`} aria-hidden>
                <g clipPath={revealOn ? `url(#${revealClipId})` : undefined}>
                <path
                  className={cx(styles.fillBetween, fillCaution && styles.fillBetweenCaution)}
                  d={fillPaths.area}
                  clipPath={`url(#${plotClipId}-between)`}
                  style={fillCaution ? undefined : { color: fillUpper.color ?? accentColor }}
                />
                </g>
              </g>
            </>
          ) : null}
          {isStacked ? (
            <g clipPath={width > 0 ? `url(#${plotClipId})` : undefined}>
              {/* Bands bottom to top, then every top edge, so no fill covers the line of the band below.
                  Edges draw from the top band down: where a band is 0 its edge sits on the edge below, and
                  the band that has the value must stay visible on top. */}
              {layout.lines.map((line) => (
                <path
                  key={`band-${line.seriesIndex}`}
                  className={`${styles.series} ${styles.area}${highlighted !== null && highlighted !== line.seriesIndex ? ` ${styles.seriesDimmed}` : ""}${animate ? ` ${motionStyles.fadeAfter}` : ""}`}
                  style={seriesMotion(line.seriesIndex)}
                  d={line.areaPath}
                  fill={`url(#${areaFillId(line.seriesIndex)})`}
                />
              ))}
              {[...layout.lines].reverse().map((line) => (
                <path
                  key={`edge-${line.seriesIndex}`}
                  className={`${styles.series} ${styles.line}${highlighted !== null && highlighted !== line.seriesIndex ? ` ${styles.seriesDimmed}` : ""}${animate ? ` ${motionStyles.draw}` : ""}`}
                  style={seriesMotion(line.seriesIndex)}
                  d={line.linePath}
                  stroke={line.color}
                  pathLength={animate ? 1 : undefined}
                />
              ))}
            </g>
          ) : null}
          {isStacked ? null : (
          <g clipPath={revealOn ? `url(#${revealClipId})` : undefined}>
          {layout.lines.map((line) => {
            const dimmed = highlighted !== null && highlighted !== line.seriesIndex;
            return (
              <g
                key={line.seriesIndex}
                className={`${styles.series}${dimmed ? ` ${styles.seriesDimmed}` : ""}`}
                clipPath={width > 0 ? `url(#${plotClipId})` : undefined}
              >
                {isArea && line.areaPath ? (
                  <path
                    className={`${styles.area}${animate && !revealOn ? ` ${motionStyles.fadeAfter}` : ""}`}
                    style={seriesMotion(line.seriesIndex)}
                    d={line.areaPath}
                    fill={`url(#${areaFillId(line.seriesIndex)})`}
                  />
                ) : null}
                <g clipPath={overOn ? `url(#${plotClipId}-below)` : undefined}>
                  <path
                    className={`${styles.line}${line.dashed ? ` ${styles.lineDashed}` : ""}`}
                    d={line.linePath}
                    stroke={line.color}
                  />
                </g>
                {overOn ? (
                  <g clipPath={`url(#${plotClipId}-above)`}>
                    <path
                      className={`${styles.line} ${styles.lineOver}${line.dashed ? ` ${styles.lineDashed}` : ""}`}
                      d={line.linePath}
                    />
                  </g>
                ) : null}
              </g>
            );
          })}
          </g>
          )}
          {layout.referenceY !== null && referenceLine ? (
            <g className={styles.reference}>
              <line
                className={styles.referenceLine}
                x1={layout.plotLeft}
                x2={layout.plotRight}
                y1={Math.round(layout.referenceY) + 0.5}
                y2={Math.round(layout.referenceY) + 0.5}
                vectorEffect="non-scaling-stroke"
              />
              <text
                className={styles.referenceLabel}
                x={layout.plotRight}
                y={layout.referenceY - 6}
                textAnchor="end"
              >
                {referenceLine.label}
              </text>
            </g>
          ) : null}
          {highlightPoints.map(({ point, index, seriesIndex }) => (
            <circle
              key={`past-${seriesIndex}-${index}`}
              className={`${styles.highlightDot}${highlighted !== null && highlighted !== seriesIndex ? ` ${styles.seriesDimmed}` : ""}`}
              cx={point.x}
              cy={point.y}
              r={4.5}
            />
          ))}
          {crossRings.map((ring) => (
            <circle key={`cross-${ring.seriesIndex}-${ring.x}`} className={`${styles.ring} ${styles.ringDanger}`} cx={ring.x} cy={ring.y} r={4} aria-hidden />
          ))}
          {markerList.map(({ marker, x }) => (
            <line
              key={`marker-${marker.index}`}
              className={styles.markerGuide}
              x1={Math.round(x) + 0.5}
              x2={Math.round(x) + 0.5}
              y1={layout.plotTop - MARKER_BAND / 2 + 12}
              y2={layout.plotBottom}
              aria-hidden
            />
          ))}
          {pins.map(({ pin, point, chipBottom, tone }) => (
            <g key={`pin-${pin.index}-${pin.label}`} className={cx(styles.pin, tone === "danger" && styles.pinDanger, animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter))} aria-hidden>
              {listPins ? null : <line className={styles.pinStem} x1={point.x} x2={point.x} y1={chipBottom} y2={point.y - 4} />}
              <circle className={styles.ring} cx={point.x} cy={point.y} r={4} />
            </g>
          ))}
          {endTags.map((tag) => (
            <circle
              key={`end-${tag.seriesIndex}`}
              className={cx(styles.dot, tag.over && styles.dotOver, animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter))}
              cx={tag.point.x}
              cy={tag.point.y}
              r={4.5}
              fill={tag.over ? undefined : tag.color}
              aria-hidden
            />
          ))}
          {layout.strip ? (
            <g className={styles.strip}>
              <line
                className={styles.stripZero}
                x1={layout.plotLeft}
                x2={layout.plotRight}
                y1={Math.round(layout.strip.zeroY) + 0.5}
                y2={Math.round(layout.strip.zeroY) + 0.5}
                vectorEffect="non-scaling-stroke"
              />
              {layout.strip.bars.map((bar) => (
                <rect
                  key={`strip-${bar.index}`}
                  className={activeSample && activeSample.index !== bar.index ? styles.stripBarQuiet : undefined}
                  x={bar.x}
                  y={bar.y}
                  width={bar.width}
                  height={bar.height}
                  fill={accentColor}
                />
              ))}
              <text className={styles.tickLabel} x={layout.plotLeft - 8} y={layout.strip.top + STRIP_LABEL_INSET} textAnchor="end" dominantBaseline="middle">
                {layout.strip.upperLabel}
              </text>
              <text className={styles.tickLabel} x={layout.plotLeft - 8} y={layout.strip.bottom - STRIP_LABEL_INSET} textAnchor="end" dominantBaseline="middle">
                {layout.strip.lowerLabel}
              </text>
            </g>
          ) : null}
          {lastPoint ? (
            <circle className={styles.dot} cx={lastPoint.x} cy={lastPoint.y} r={4.5} fill={lastLine?.color} />
          ) : null}
          {activeSample ? (
            <line
              className={styles.crosshair}
              x1={activeSample.x}
              x2={activeSample.x}
              y1={layout.plotTop}
              y2={hitBottom}
            />
          ) : null}
          {activeSample
            ? visibleLines.map((line) => {
                const point = line.points[activeSample.index];
                if (!point || !line.present[activeSample.index]) return null;
                return (
                  <circle
                    key={`dot-${line.seriesIndex}`}
                    className={styles.dot}
                    cx={point.x}
                    cy={point.y}
                    r={5}
                    fill={line.color}
                  />
                );
              })
            : null}
          {layout.categoryLabels.map((entry) => (
            <text
              key={entry.index}
              x={entry.x}
              y={entry.y}
              className={cx(styles.categoryLabel, dangerStarts.has(entry.index) && styles.categoryLabelDanger)}
              textAnchor="middle"
              dominantBaseline="hanging"
            >
              {entry.label}
            </text>
          ))}
          {layout.ticks.map((tick) => (
            <text
              key={`tick-${tick.value}`}
              x={tick.x}
              y={tick.y}
              className={styles.tickLabel}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {tick.label}
            </text>
          ))}
          {width > 0 ? (
            <rect
              className={styles.overlay}
              x={layout.plotLeft}
              y={layout.plotTop}
              width={Math.max(layout.plotRight - layout.plotLeft, 1)}
              height={Math.max(hitBottom - layout.plotTop, 1)}
              onPointerMove={handlePlotPointer}
              onPointerLeave={clearSample}
            />
          ) : null}
          {layout.samples.map((sample) => (
            <rect
              key={`hit-${sample.index}`}
              className={styles.hit}
              x={sample.hitX}
              y={layout.plotTop}
              width={sample.hitWidth}
              height={Math.max(hitBottom - layout.plotTop, 1)}
              tabIndex={0}
              role="button"
              aria-label={sampleLabel(sample.index, sample.label)}
              onFocus={() => setActiveIndex(sample.index)}
              onBlur={clearSample}
            />
          ))}
        </svg>
        {lastPoint && lastLine ? (
          <span className={styles.lastValue} style={{ left: lastPoint.x, top: lastPoint.y }} aria-hidden>
            {formatValue(lastLine.data[lastIndex])}
          </span>
        ) : null}
        {(listPins ? [] : pins).map(({ pin, chipBottom, left, tone }) => (
          <span
            key={`pin-chip-${pin.index}-${pin.label}`}
            className={cx(styles.pinChip, tone === "danger" && styles.pinDanger, animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter))}
            style={{ left, top: chipBottom }}
            aria-hidden
          >
            {pin.label}
            {pin.value ? <span className={styles.pinValue}> {pin.value}</span> : null}
          </span>
        ))}
        {endTags.map((tag) => (
          <span
            key={`end-chip-${tag.seriesIndex}`}
            className={cx(
              styles.endTag,
              tag.dashed ? styles.endTagOutline : styles.endTagStrong,
              tag.over && styles.endTagOver,
              tag.nearEnd && styles.endTagLeft,
              animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter),
            )}
            style={{ left: tag.point.x, top: tag.point.y }}
            aria-hidden
          >
            {tag.text}
          </span>
        ))}
        {endLabels.map((entry) => (
          <span
            key={`end-label-${entry.seriesIndex}`}
            className={cx(styles.endLabel, animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter))}
            style={{ left: layout.plotRight + END_LABEL_GAP, top: entry.centre }}
            aria-hidden
          >
            <span className={styles.endLabelName} style={{ color: entry.color }}>{entry.label}</span>
            <span className={styles.endLabelValue}>{entry.value}</span>
          </span>
        ))}
        {markerList.map(({ marker, end, left, showLabel }) => (
          <span
            key={`marker-chip-${marker.index}`}
            className={cx(styles.marker, end && styles.markerEnd, animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter))}
            style={{ left, top: layout.plotTop - MARKER_BAND / 2 }}
            aria-hidden
          >
            {marker.steps.map((step, stepIndex) => (
              <span key={`${step.n}-${stepIndex}`} className={cx(styles.markerStep, step.tone === "danger" && styles.markerStepDanger, step.tone === "brand" && styles.markerStepBrand)}>
                {step.n}
              </span>
            ))}
            {showLabel ? <span className={styles.markerLabel}>{marker.label}</span> : null}
          </span>
        ))}
        {callout && calloutAt ? (
          <span
            className={cx(styles.callout, fillCaution && styles.calloutCaution, animate && (revealOn ? motionStyles.revealAfter : motionStyles.fadeAfter))}
            style={{ left: calloutAt.x, top: calloutAt.y }}
            aria-hidden
          >
            <span className={styles.calloutLine}>
              {callout.value ? <span className={styles.calloutValue}>{callout.value}</span> : null}
              <span className={styles.calloutText}>{narrow && callout.narrowText ? callout.narrowText : callout.text}</span>
            </span>
            {callout.detail && !narrow ? <span className={styles.calloutDetail}>{callout.detail}</span> : null}
          </span>
        ) : null}
        {activeSample ? (
          <div
            className={`${frameStyles.tooltip}${flipTooltip ? ` ${frameStyles.tooltipFlip}` : ""}`}
            style={{ left: activeSample.x, top: layout.plotTop }}
            role="status"
            aria-live="polite"
          >
            <p className={frameStyles.tooltipTitle}>{activeSample.label}</p>
            {readingOrder.map((line) => {
              const raw = isStacked ? stackValueAt(line.seriesIndex, activeSample.index) : (line.data[activeSample.index] ?? 0);
              const total = stackTotals?.[activeSample.index] ?? 0;
              return (
                <div key={line.seriesIndex} className={frameStyles.tooltipRow}>
                  <span className={frameStyles.tooltipKey} style={{ background: line.color }} aria-hidden />
                  <span className={frameStyles.tooltipShare}>{line.label}</span>
                  <span className={frameStyles.tooltipValue}>
                    {isPercent
                      ? `${sharePercent(raw, total)}% · ${formatValue(raw)}`
                      : gapMissing && !Number.isFinite(line.data[activeSample.index]) ? "—" : formatValue(raw)}
                  </span>
                </div>
              );
            })}
            {isStacked ? (
              <div className={`${frameStyles.tooltipRow} ${styles.tooltipTotal}`}>
                <span className={frameStyles.tooltipKey} aria-hidden />
                <span className={frameStyles.tooltipShare}>Total</span>
                <span className={frameStyles.tooltipValue}>{formatValue(stackTotals?.[activeSample.index] ?? 0)}</span>
              </div>
            ) : null}
            {strip ? (
              <div className={frameStyles.tooltipRow}>
                <span className={`${frameStyles.tooltipKey} ${frameStyles.tooltipKeySquare}`} style={{ background: accentColor }} aria-hidden />
                <span className={frameStyles.tooltipShare}>{strip.label}</span>
                <span className={frameStyles.tooltipValue}>
                  {Number.isFinite(strip.data[activeSample.index]) ? formatStrip(strip.data[activeSample.index]) : "—"}
                </span>
              </div>
            ) : null}
            {(() => {
              const note = tooltipNote?.(activeSample.index);
              return note ? <p className={frameStyles.tooltipNote}>{note}</p> : null;
            })()}
          </div>
        ) : null}
      </div>
      {legend === "narrow" && legendNode ? <div className={styles.legendBelow}>{legendNode}</div> : null}
      {listPins && pins.length ? (
        // Narrow: the pins as a short list under the plot, in axis order. The rings stay on the points.
        <ol className={styles.pinList} aria-label={`${title ? `${title}: ` : ""}marked points`}>
          {[...pins].sort((a, b) => a.pin.index - b.pin.index).map(({ pin, seriesIndex, tone }) => (
            <li key={`pin-item-${pin.index}-${pin.label}`} className={cx(styles.pinItem, tone === "danger" && styles.pinDanger)}>
              <span className={styles.pinKey} style={{ background: series[seriesIndex]?.color }} aria-hidden />
              <span className={styles.pinText}>
                {labels[pin.index]} · {pin.label}
              </span>
              {pin.value ? <span className={styles.pinValue}>{pin.value}</span> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </ChartFrame>
  );
}
