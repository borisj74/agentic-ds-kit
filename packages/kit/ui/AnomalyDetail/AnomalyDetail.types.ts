import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { ActivityEvent } from "../ActivityFeed/ActivityFeed.types";
import type {
  LineChartAnnotation,
  LineChartFillBetween,
  LineChartLegend,
  LineChartMarker,
  LineChartReference,
  LineChartSeries,
  LineChartXBand,
} from "../LineChart/LineChart.types";

/** Where the anomaly is. Anything but open hides Review fix and Not the cause. */
export type AnomalyStatus = "open" | "fixing" | "resolved" | "dismissed";

/** How much it matters. Shown as a Badge in words ("High severity"). */
export type AnomalySeverity = "low" | "medium" | "high";

/** How sure the agent is of the likely cause, in words. */
export type AnomalyConfidence = "low" | "medium" | "high";

/** What the agent found when it checked another cause. */
export type AnomalyVerdict = "ruled-out" | "unverified";

/** The What happened chart: passed to a kit LineChart (variant line). */
export interface AnomalyChart {
  labels: string[];
  /** Use a dashed series for what was expected or last period. */
  series: LineChartSeries[];
  /** One line under the Card title, e.g. what each line is. */
  description?: string;
  /** One sentence under the tooltip rows for a sample, e.g. what changed just before. */
  tooltipNote?: (index: number) => string | undefined;
  referenceLine?: LineChartReference;
  /** Numbered key moments above the plot, like "1 2 3 · Key rotated 22:54"; number them as the evidence. */
  markers?: LineChartMarker[];
  /** Shade the gap between what was expected and what arrived, like { upper: 1, lower: 0, label, tone: "caution", callout }. */
  fillBetween?: LineChartFillBetween;
  /** A shaded stretch of the x axis. */
  xBand?: LineChartXBand;
  /** Pins on single points. */
  annotations?: LineChartAnnotation[];
  /** Gridlines and value labels only at these values, like [1000, 2000]. */
  gridValues?: number[];
  /** LineChart legend: auto, none, or narrow (only when the chart is narrow, under it). Use none or narrow with series endLabel. */
  legend?: LineChartLegend;
}

/** One impact figure under the chart, e.g. { label: "Revenue at stake", value: "€21,600" }. */
export interface AnomalyImpact {
  id: string;
  label: string;
  value: string;
}

/** The agent's likely cause, shown as a large warning InsightCard. */
export interface AnomalyCause {
  title: string;
  /** A sentence or two; inline nodes such as a mono error code are fine. */
  description?: ReactNode;
  confidence: AnomalyConfidence;
  /** Joins the confidence words, e.g. "91%" in "High confidence · 91%". */
  confidenceNote?: string;
  /** e.g. "5 sources". */
  source?: string;
  /** Evidence event ids the cause rests on; the cause cites them by their step number ("Backed by evidence 1 2 3"). Unknown ids are skipped. */
  evidenceIds?: string[];
}

/** One plain deadline under the header, like the day queued events expire. */
export interface AnomalyDeadline {
  /** Set strong, e.g. "The first queued events expire Sun 7 Dec at 22:54". */
  label: string;
  /** After " · ", e.g. "6 days left, nothing lost yet". */
  note?: string;
}

/** A cause the agent checked, e.g. { label: "Customers used less", detail: "App counts are up 3.4%", verdict: "ruled-out" }. */
export interface AnomalyAlternative {
  id: string;
  label: string;
  detail?: string;
  verdict: AnomalyVerdict;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AnomalyDetailOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AnomalyDetailProps extends Omit<ComponentPropsWithoutRef<"section">, AnomalyDetailOwnedKeys> {
  /** The anomaly in words, e.g. "EU-West usage stopped reaching billing". The block's h2. */
  title: string;
  /** Line under the title, e.g. "Flagged by Usage watcher at 06:40 on Mon 1 Dec". */
  lead?: string;
  /** A caution line under the lead with a clock: the one date that sets the pace. Left out, no line. */
  deadline?: AnomalyDeadline;
  /** Default "open". */
  status?: AnomalyStatus;
  /** Left out, no severity Badge. */
  severity?: AnomalySeverity;
  chart: AnomalyChart;
  /** 2–4 figures; more than four are cut to four. */
  impact?: AnomalyImpact[];
  /** Left out, the cause card says the agent has no likely cause yet. */
  cause?: AnomalyCause;
  /** ActivityFeed events, shown oldest first and numbered (1 for the oldest) as ActivityFeed variant history titled Evidence. */
  evidence?: ActivityEvent[];
  alternatives?: AnomalyAlternative[];
  /** Which agent flagged it, e.g. "Usage watcher". Joins the cause eyebrow. */
  agent?: string;
  /** Review fix: outline neutral md, last in the cause card footer. Open status with a cause only. */
  onReviewFix?: () => void;
  /** Not the cause: ghost neutral md, before Review fix. Open status with a cause only. */
  onRejectCause?: () => void;
  /** Check now: an outline sm Button on each unverified alternative's row. Open status only. */
  onCheckAlternative?: (id: string) => void;
  ref?: Ref<HTMLElement>;
}
