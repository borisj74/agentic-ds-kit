import type { ComponentPropsWithoutRef, MouseEventHandler, Ref } from "react";
import type { BadgeTone } from "../Badge/Badge.types";
import type { DeltaGoodWhen } from "../Delta/Delta.types";
import type { KitIcon } from "../Button/lucideName";
import type { KitLinkComponent } from "../shared/link";

export type ScorecardTrend = "up" | "down" | "flat" | "neutral";

export type ScorecardSize = "sm" | "md" | "lg";

/** Delta color when it is not the trend's (up green, down red). */
export type ScorecardDeltaTone = "success" | "warning" | "danger" | "neutral";

/** Which way a change is good: `up` (pass rate, revenue) or `down` (cost, latency, churn). */
export type ScorecardGoodWhen = DeltaGoodWhen;

/** `card` is the framed tile. `plain` drops the frame for a divided strip (Scoreboard appearance divided). */
export type ScorecardAppearance = "card" | "plain";

/** How a selected card is announced: `toggle` (aria-pressed) or `radio` (role radio, aria-checked) inside a radiogroup. */
export type ScorecardSelectionRole = "toggle" | "radio";

/** How the sparkline draws. `plain` is the thin line (default). `reference` adds an area, faint grid, a dashed reference line, dots on the last points and start/end dates. `expressive` is a smooth curve with a soft area, an optional dashed previous period and an end dot with the value. */
export type ScorecardSparklineVariant = "plain" | "area" | "reference" | "expressive";

/** `chart` draws the sparkline in --chart-1 (default). `trend` colours it like the delta: success, danger, warning or neutral. */
export type ScorecardSparklineTone = "chart" | "trend";

/** `inline` is the delta as text with its arrow (default). `badge` puts it on the tone's subtle fill (kit Delta appearance soft). */
export type ScorecardDeltaAppearance = "inline" | "badge";

/** `plain` is the icon alone in icon.muted. `tinted` sets it on a small surface.muted tile, like Card's icon. */
export type ScorecardIconAppearance = "plain" | "tinted";

/** `plain` and `area` only. `linear` joins the points with straight lines (default); `smooth` draws a monotone curve. */
export type ScorecardSparklineCurve = "linear" | "smooth";

/** Footer link: a kit Link (standalone) on the right. `label` says where it goes, e.g. "View revenue report". */
export interface ScorecardFooterLink {
  type: "link";
  label: string;
  href: string;
  /** Router link to render instead of <a>, e.g. Next.js Link. Ignored when external. */
  linkAs?: KitLinkComponent;
  /** Opens in a new tab, like kit Link external. */
  external?: boolean;
}

/** Footer actions: an outline sm Button on the right, and an optional ghost sm IconButton on the left. */
export interface ScorecardFooterAction {
  type: "action";
  /** Right: kit Button sm, outline, neutral. */
  action: { label: string; onClick?: MouseEventHandler<HTMLButtonElement>; iconStart?: KitIcon };
  /** Left: kit IconButton sm, ghost, neutral, with a kit Tooltip. `label` is its accessible name and the tooltip, e.g. "Download revenue CSV". */
  iconAction?: { icon: KitIcon; label: string; onClick?: MouseEventHandler<HTMLButtonElement> };
}

/** A divider, then a link or actions at the card's foot. Leave it out for no footer. Not rendered with `onClick`. */
export type ScorecardFooter = ScorecardFooterLink | ScorecardFooterAction;

/** A dashed guide on a `reference` sparkline, e.g. a target. */
export interface ScorecardReference {
  value: number;
  /** Short text drawn above the start of the line, e.g. "Target $400k". */
  label: string;
}

/** Whether a meter is good when full (`higher`) or when it stays under its limit (`lower`). */
export type ScorecardMeterDirection = "higher" | "lower";

/** Progress toward a target or under a limit, drawn with kit Meter (bar, sm). */
export interface ScorecardMeter {
  value: number;
  /** The target (`higher`) or limit (`lower`). Must be above 0. */
  max: number;
  /** Text after the bar, e.g. "of $450k target" or "of 3.0% limit". */
  label: string;
  direction?: ScorecardMeterDirection;
}

/** Native article attributes the kit sets itself (or replaces with its own prop). */
type ScorecardOwnedKeys = "children" | "onClick" | "aria-labelledby" | "aria-pressed";

/** `ref`, `className` and other native attributes land on the root: `<button>` when `onClick` is set, `<article>` otherwise. */
export interface ScorecardProps extends Omit<ComponentPropsWithoutRef<"article">, ScorecardOwnedKeys> {
  label: string;
  value: string;
  delta?: string;
  trend?: ScorecardTrend;
  /**
   * Override the delta color (default: from `trend`). E.g. `warning` for an amber "3 urgent"
   * count. The icon follows `trend`; with trend `neutral` a status icon shows instead of the dash.
   */
  deltaTone?: ScorecardDeltaTone;
  /**
   * Which way is good, passed to the kit Delta. With trend up or down the delta reads
   * "Better · +6.3 pts" (CircleCheck, neutral) or "Worse · +17%" (TriangleAlert, danger), so a
   * rising cost never reads as good news. `deltaTone` still overrides the colour. Flat and
   * neutral are not judged.
   */
  goodWhen?: ScorecardGoodWhen;
  /** `badge` draws the delta on the tone's subtle fill (kit Delta appearance soft). Default `inline`. */
  deltaAppearance?: ScorecardDeltaAppearance;
  hint?: string;
  size?: ScorecardSize;
  /** A Lucide name before the label. Decorative (aria-hidden). */
  icon?: KitIcon;
  /** With `icon`: `plain` (default) or `tinted` on a surface.muted tile. */
  iconAppearance?: ScorecardIconAppearance;
  badge?: string;
  badgeTone?: BadgeTone;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /**
   * With `onClick`: the card is a toggle in a picker (e.g. the metric a chart shows). Sets
   * `aria-pressed`, draws the selected style, and adds the badge to the button's name, so a
   * badge such as "Charted" on the selected card is read with it. Leave undefined otherwise.
   */
  selected?: boolean;
  /**
   * With `onClick` and `selected`: `toggle` (default) sets aria-pressed; `radio` sets role radio
   * and aria-checked for a card in a radiogroup. Scoreboard selectable sets radio itself.
   */
  selectionRole?: ScorecardSelectionRole;
  /**
   * A small trend line under the value, oldest first. Decorative (aria-hidden) unless
   * `sparklineSummary` is set: the delta and hint carry the meaning. Needs two or more finite
   * numbers; others are skipped.
   */
  sparkline?: number[];
  /** How the sparkline draws. Default `plain`. `area` adds a soft fill under the line. */
  sparklineVariant?: ScorecardSparklineVariant;
  /**
   * `plain` and `area` only. `trend` colours the line and fill from the same tone as the delta
   * (trend, deltaTone, goodWhen), so a down trend turns both red. Default `chart` (--chart-1).
   */
  sparklineTone?: ScorecardSparklineTone;
  /** `plain` and `area` only: `linear` (default) or `smooth`. Reference stays linear, expressive stays smooth. */
  sparklineCurve?: ScorecardSparklineCurve;
  /** `plain` and `area` only: a dot with a soft ring on the latest point, in the line's tone. Decorative. Default false. */
  sparklineMarker?: boolean;
  /**
   * A text summary of the chart, e.g. "Revenue rose from $38k to $48k over 30 days". With it the
   * sparkline (any variant) is role img named by this text; without it the sparkline stays aria-hidden.
   */
  sparklineSummary?: string;
  /** `reference` only: a dashed guide line with a label. */
  reference?: ScorecardReference;
  /** `expressive` only: the previous period, oldest first, drawn dashed in --chart-5 with a legend. */
  compare?: number[];
  /** `reference` only: darker dots on the last N points. */
  highlightLast?: number;
  /** `reference` only: start and end dates under the line, e.g. ["Aug 28", "Nov 20"]. */
  sparklineDates?: [string, string];
  /** A bar toward a target or under a limit in place of the sparkline. */
  meter?: ScorecardMeter;
  /** A divider, then a link or actions at the foot. Ignored with `onClick` (a button cannot hold other controls). */
  footer?: ScorecardFooter;
  appearance?: ScorecardAppearance;
  fill?: boolean;
  ref?: Ref<HTMLElement>;
}
