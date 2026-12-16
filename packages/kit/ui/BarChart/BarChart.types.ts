import type { ComponentPropsWithoutRef, Ref, ReactNode } from "react";
import type { ChartFrameOwnedKeys } from "../shared/ChartFrame";
import type { AxisLabelFormatter, ChartDatum, ChartSeries } from "../shared/chartMath";

export type BarChartOrientation = "vertical" | "horizontal";

/** Opt-in dashed line across the plot at one value, like a daily pace or a budget. Same shape as LineChart's. */
export interface BarChartReference {
  value: number;
  /** Read in the names of bars past the line, e.g. "Pace"; not drawn on the plot. Say what it means in `description`. */
  label: string;
  /**
   * warning: bars over the line take the warning fill and the rest a neutral grey, so the days past
   * a pace stand out. A datum's own `color` still wins. Single series only.
   */
  overTone?: "warning";
}

/** `ref`, `className` and other attributes land on the root `<figure>` (not the SVG). `title` is the chart heading. */
export interface BarChartProps extends Omit<ComponentPropsWithoutRef<"figure">, ChartFrameOwnedKeys> {
  /** Kit Buttons in the chart header, before the Table toggle, like an icon-only Ask. */
  actions?: ReactNode;
  data?: ChartDatum[];
  categories?: string[];
  series?: ChartSeries[];
  title?: string;
  description?: string;
  orientation?: BarChartOrientation;
  height?: number;
  showGrid?: boolean;
  showTable?: boolean;
  emptyLabel?: string;
  isLoading?: boolean;
  /** Draw every Nth axis label (1 = all). With neither this nor `formatLabel`, labels thin out automatically only when they would overlap. */
  tickInterval?: number;
  /** Text drawn for each axis label; return "" to hide one (turns off automatic thinning). The data table and accessible names keep the raw category. */
  formatLabel?: AxisLabelFormatter;
  /** Bars grow from the zero line with a short stagger when they first appear. Off under reduced motion. Default false. */
  animate?: boolean;
  /** Opt-in dashed line at `value`; the value axis widens to include it. Off by default. */
  referenceLine?: BarChartReference;
  className?: string;
  ref?: Ref<HTMLElement>;
}
