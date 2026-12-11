import type { ComponentPropsWithoutRef, Ref, ReactNode } from "react";
import type { ChartFrameOwnedKeys } from "../shared/ChartFrame";
import type { AxisLabelFormatter, ChartDatum, ChartSeries } from "../shared/chartMath";

export type LineChartVariant = "line" | "area";
export type LineChartCurve = "smooth" | "linear";
export type LineChartStack = "none" | "stacked" | "percent";

/** A series; `dashed` draws it as a dashed line with no area fill, for a comparison such as the previous period. */
export interface LineChartSeries extends ChartSeries {
  dashed?: boolean;
  /**
   * A chip at the series' last value, with a dot on the point. `true` writes "<label> · <value>";
   * a string is the chip text, like "31 Dec · $5,180". A solid series gets a strong chip (where things
   * stand now), a dashed one an outlined chip. Decorative (aria-hidden): the value stays in the table
   * and the point's name.
   */
  endTag?: boolean | string;
}

/** What a missing (non-finite) value in a series does: plot as 0 (default) or break the line there. */
export type LineChartMissing = "zero" | "gap";

/** Tone of an x band or a pin: neutral, or danger for something gone wrong (over budget, a spike). */
export type LineChartMarkTone = "neutral" | "danger";

/** A shaded stretch of the x axis, like the days past a budget. */
export interface LineChartXBand {
  /** First and last label index the band covers (inclusive). */
  from: number;
  to: number;
  /** Short text at the band's top left, like "Over budget · 8 days". Read in the names of the points inside it. */
  label?: string;
  /** danger tints the band and its label, and colours the axis label at `from`. Default neutral. */
  tone?: LineChartMarkTone;
}

/** A pin on one point: a ring on the point, a thin stem, and a chip with a label and value. */
export interface LineChartAnnotation {
  /** Label index of the point. */
  index: number;
  /** Chip text, like "Collections agent". */
  label: string;
  /** Chip value after the label, like "+$203", in the tone colour. */
  value?: string;
  /** Default neutral. */
  tone?: LineChartMarkTone;
  /** Series the pin sits on, by position in `series`. Default: the first solid series. */
  series?: number;
}

/**
 * A filled band between two series where the first runs above the second, like the gain on the
 * previous period. Fills only where `upper` is above `lower`.
 */
export interface LineChartFillBetween {
  /** Position in `series` of the line on top, e.g. this period. */
  upper: number;
  /** Position in `series` of the line below, e.g. the dashed previous period. */
  lower: number;
  /** Legend and table text, e.g. "Gain on prior". */
  label: string;
}

/** Where annotations go: `pins` (default) always draws stems and chips; `auto` lists them under the chart when it is narrow. */
export type LineChartAnnotationLayout = "pins" | "auto";

/** Which points past the reference line get the accent dot. */
export type LineChartReferenceHighlight = "above" | "below";

/** One horizontal reference, like a target or last period's average. */
export interface LineChartReference {
  value: number;
  /** Shown at the line's end and read in the table and point names, e.g. "Target". */
  label: string;
  /** Mark points of solid series above (or below) the line with an accent dot. Not with stack. */
  highlight?: LineChartReferenceHighlight;
  /** danger draws every line in danger where it runs past (above) the reference value, with a ring where it crosses. Not with stack. */
  overTone?: "danger";
}

/** A bar strip under the plot on the same labels, like net change per day. Bars go above and below zero. */
export interface LineChartChangeStrip {
  /** Legend, tooltip, table and accessible names, e.g. "Net change per day". */
  label: string;
  /** One value per label; positive bars go up from zero, negative down. Missing values draw no bar. */
  data: number[];
  /** Text for strip values and its two axis labels. Default: a signed compact number, e.g. +1,200 or −1,600. */
  format?: (value: number) => string;
}

/** `ref`, `className` and other attributes land on the root `<figure>` (not the SVG). `title` is the chart heading. */
export interface LineChartProps extends Omit<ComponentPropsWithoutRef<"figure">, ChartFrameOwnedKeys> {
  /** Kit Buttons in the chart header, before the Table toggle, like an icon-only Ask. */
  actions?: ReactNode;
  data?: ChartDatum[];
  labels?: string[];
  series?: LineChartSeries[];
  /** A dashed horizontal line at `value` with its label; the value axis widens to include it. */
  referenceLine?: LineChartReference;
  title?: string;
  /**
   * The chart's point in one line, set large between `title` and `description`, like "Up $5.3k on
   * the prior 30 days". A node can tint part of it with a kit text colour. With it the legend sits
   * beside the Table toggle, and on its own row when the chart is narrow.
   */
  finding?: ReactNode;
  description?: string;
  variant?: LineChartVariant;
  /**
   * Only with `variant="area"`. `stacked` piles the series as bands so the top edge is the total;
   * `percent` scales each column to 100% to show each series' share. Missing or negative values count
   * as 0. Ignored (with a development warning) for `variant="line"`. Default "none".
   */
  stack?: LineChartStack;
  /** "smooth" (default) rounds the line through every point without overshooting it (monotone); "linear" draws straight segments. */
  curve?: LineChartCurve;
  height?: number;
  showGrid?: boolean;
  showTable?: boolean;
  includeZero?: boolean;
  emptyLabel?: string;
  isLoading?: boolean;
  /** Draw every Nth axis label (1 = all). With neither this nor `formatLabel`, labels thin out automatically only when they would overlap. */
  tickInterval?: number;
  /** Text drawn for each axis label; return "" to hide one (turns off automatic thinning). The data table and accessible names keep the raw label. */
  formatLabel?: AxisLabelFormatter;
  /** Mark the latest point of the first solid series with a dot and its value. Default false. */
  highlightLast?: boolean;
  /** A short bar strip under the plot that shares the labels, crosshair, tooltip and table. */
  changeStrip?: LineChartChangeStrip;
  /** When set, the chart shows the kit's "Couldn't load" row with this message in place of the plot. */
  error?: string;
  /** Shows Retry on the error row. */
  onRetry?: () => void;
  /** One sentence under the tooltip rows for a sample, like "The largest drop in 30 days". Return undefined for none. */
  tooltipNote?: (index: number) => string | undefined;
  /** Missing values: "zero" (default) plots them as 0; "gap" breaks the line, so a series can stop at today or start there. Not with stack. */
  missing?: LineChartMissing;
  /** A shaded stretch of the x axis behind the lines, like the days past a budget. */
  xBand?: LineChartXBand;
  /** More shaded stretches, drawn with `xBand`, like each weekend on a day axis. */
  xBands?: LineChartXBand[];
  /** Fill between two series where the upper one is above, like the gain on the prior period. Not with stack. */
  fillBetween?: LineChartFillBetween;
  /** Pins on single points, like spikes, each with a stem and a chip. Read in that point's name. */
  annotations?: LineChartAnnotation[];
  /** `auto` lists the annotations under the plot (date, label, value) below 40rem of chart width and keeps only their rings. Default `pins`. */
  annotationLayout?: LineChartAnnotationLayout;
  /** Lines draw in and area fills fade in after when the chart first appears. Off under reduced motion. Default false. */
  animate?: boolean;
  className?: string;
  ref?: Ref<HTMLElement>;
}
