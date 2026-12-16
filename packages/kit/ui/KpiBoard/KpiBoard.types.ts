import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { ChartDatum } from "../shared/chartMath";
import type { KitIcon } from "../Button/lucideName";
import type { BarListDatum, BarListGoodWhen } from "../BarList/BarList.types";
import type { DataTableColumn, DataTableRow } from "../DataTable/DataTable.types";
import type { LineChartAnnotation, LineChartXBand } from "../LineChart/LineChart.types";
import type {
  ScorecardDeltaTone,
  ScorecardGoodWhen,
  ScorecardSparklineTone,
  ScorecardTrend,
} from "../Scorecard/Scorecard.types";

/** A time range the whole board switches to, e.g. { value: "30d", label: "30 days" }. */
export interface KpiBoardRange {
  value: string;
  label: string;
}

/** A metric's figures for one range. Pre-formatted: currency and units stay with the caller. */
export interface KpiBoardValue {
  value: string;
  delta?: string;
  trend?: ScorecardTrend;
  deltaTone?: ScorecardDeltaTone;
  /** Muted text after the delta for this range, e.g. "vs Oct". Default "last <range label>". */
  hint?: string;
}

/** The chart of a metric for one range: what it says, and what to draw beside the line. */
export interface KpiBoardChart {
  /** The point in one line, set large above the chart, like "Up $5.3k on the prior 30 days". A node can tint the amount. */
  finding?: ReactNode;
  /** One sentence under the finding on why, like "Northwind Traders and Umbrella Health brought half of it." */
  why?: string;
  /** The previous period on the same labels: a dashed line, with the gain over it filled as "Gain on prior". */
  prior?: number[];
  /** Pins on the points that moved it. Listed under the chart when it is narrow. */
  annotations?: LineChartAnnotation[];
  /** Shaded stretches, like weekends on a day axis. */
  xBands?: LineChartXBand[];
  /** With prior: the chip on the latest point, formatted by the caller, like "12 Nov · $1,970". Default "<label> · <value>". */
  endTag?: string;
}

/** A breakdown card beside the table for one range, drawn as a kit BarList (scale total). */
export interface KpiBoardBreakdown {
  /** Card title, like "Revenue by plan". */
  title: string;
  /** Card subtitle, like "Enterprise brings 44% of revenue from 38 accounts". */
  description?: string;
  data: BarListDatum[];
  /** Value text, like a currency. Default the chart format. */
  valueFormatter?: (value: number) => string;
  /** Which way is good for the change Badge. Default higher. */
  goodWhen?: BarListGoodWhen;
}

/** Sparkline style of a metric's card. */
export type KpiBoardSparklineVariant = "plain" | "area";

/** One KPI: a Scorecard in the strip, and when selected, the chart and the table. */
export interface KpiBoardMetric {
  id: string;
  label: string;
  /**
   * Which way is good, passed through Scorecard to the kit Delta: "Better · +4.2%" or
   * "Worse · +18.0%". Up for revenue, down for overdue or churn.
   */
  goodWhen?: ScorecardGoodWhen;
  /** Figures per range value. A range with no entry shows "—". */
  values: Record<string, KpiBoardValue>;
  /** Columns of the table behind this metric (e.g. Customer, Revenue, Change). */
  columns: DataTableColumn[];
  /** Table heading, e.g. "Top customers". Default "Top rows". */
  rowsTitle?: string;
  /** Numeric column key to rank rows by, highest first. Without it rows keep their order. */
  rankBy?: string;
  /** Line under the table heading, like "Change in revenue per customer, 30 days". */
  rowsSubtitle?: string;
  /** A Lucide name on a tinted tile before the label. Decorative. */
  icon?: KitIcon;
  /** With it the card draws the metric's series for the range as a smooth sparkline with a dot on the latest point. */
  sparklineVariant?: KpiBoardSparklineVariant;
  /** `chart` (default) or `trend`: the line takes the delta's tone, so Worse turns it red. */
  sparklineTone?: ScorecardSparklineTone;
  /** Chart extras per range value: finding, why, prior period, pins and shaded stretches. */
  chart?: Record<string, KpiBoardChart>;
  /** A breakdown card beside the table per range value. Without it the table takes the full width. */
  breakdown?: Record<string, KpiBoardBreakdown>;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type KpiBoardOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface KpiBoardProps extends Omit<ComponentPropsWithoutRef<"section">, KpiBoardOwnedKeys> {
  /** Three to six KPIs. Five or six wrap in the Scoreboard. */
  metrics: KpiBoardMetric[];
  /** Chart samples by metric id, then range value: series[metricId][range]. */
  series: Record<string, Record<string, ChartDatum[]>>;
  /** Table rows by metric id, then range value: rows[metricId][range]. Each row needs an `id`. */
  rows: Record<string, Record<string, DataTableRow[]>>;
  /** The range choices, in order. Two to four. */
  ranges: KpiBoardRange[];
  /** Controlled range. */
  range?: string;
  /** Uncontrolled starting range. Default the first range. */
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  /** Controlled selected metric id. */
  selectedMetric?: string;
  /** Uncontrolled starting metric. Default the first metric. */
  defaultSelectedMetric?: string;
  onSelectedMetricChange?: (metricId: string) => void;
  /** How many rows the table shows. Default 5. */
  rowLimit?: number;
  /** Line under the heading, e.g. "Acme · all regions". */
  description?: string;
  /** Block heading. Default "Key metrics". */
  title?: string;
  ref?: Ref<HTMLElement>;
}
