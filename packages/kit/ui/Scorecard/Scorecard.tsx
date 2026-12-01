"use client";

import { useId, type Ref } from "react";
import { Badge } from "../Badge";
import { Delta, resolveDeltaTone } from "../Delta";
import type { DeltaDirection } from "../Delta";
import { LucideByName } from "../Button/lucideName";
import type { ScorecardDeltaTone, ScorecardProps, ScorecardTrend } from "./Scorecard.types";
import { cx } from "../shared/cx";
import styles from "./Scorecard.module.css";
import { ScorecardMeterBar, ScorecardSparkline } from "./ScorecardVisual";
import { meterState, sparklineLayout } from "./scorecardVisual.logic";
import { nisthaAttr } from "../shared/inspect";
import { NumberRoll } from "../NumberTransition/NumberTransition";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Link } from "../Link";
import { Tooltip } from "../Tooltip";
import { CardFooter } from "../Card/CardFooter";
import { smoothPath, type PathPoint } from "../shared/curve";

export type {
  ScorecardProps,
  ScorecardTrend,
  ScorecardSize,
  ScorecardDeltaTone,
  ScorecardGoodWhen,
  ScorecardAppearance,
  ScorecardSelectionRole,
  ScorecardSparklineVariant,
  ScorecardSparklineTone,
  ScorecardDeltaAppearance,
  ScorecardIconAppearance,
  ScorecardSparklineCurve,
  ScorecardFooter,
  ScorecardFooterLink,
  ScorecardFooterAction,
  ScorecardReference,
  ScorecardMeter,
  ScorecardMeterDirection,
} from "./Scorecard.types";

const SPARK_W = 100;
const SPARK_H = 24;

/** Sparkline points in a 100 × 24 box, or null with fewer than two finite values. */
function sparklineCoords(values: number[] | undefined): PathPoint[] | null {
  const finite = (values ?? []).filter((v) => Number.isFinite(v));
  if (finite.length < 2) return null;
  const min = Math.min(...finite);
  const max = Math.max(...finite);
  const span = max - min || 1;
  const step = SPARK_W / (finite.length - 1);
  return finite.map((v, i) => {
    const x = i * step;
    // Flat series sit in the middle; otherwise 1 unit of headroom so the stroke is not clipped.
    const y = max === min ? SPARK_H / 2 : 1 + (SPARK_H - 2) * (1 - (v - min) / span);
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  });
}

/** Polyline points for the sparkline in a 100 × 24 box, or null with fewer than two finite values. */
export function sparklinePoints(values: number[] | undefined): string | null {
  const coords = sparklineCoords(values);
  return coords ? coords.map((p) => `${p.x},${p.y}`).join(" ") : null;
}

/** Trend to kit Delta direction. `neutral` has no direction and reads as no change. */
const TREND_DIRECTION: Record<ScorecardTrend, DeltaDirection> = {
  up: "up",
  down: "down",
  flat: "flat",
  neutral: "flat",
};

const DELTA_TONE_CLASS: Record<ScorecardDeltaTone, string> = {
  success: styles.up,
  warning: styles.warning,
  danger: styles.down,
  neutral: styles.neutral,
};

/**
 * Trend `neutral` with a deltaTone is a status, not a change (e.g. an amber "3 urgent"), so it
 * shows the tone's status icon instead of a Delta arrow.
 */
const DELTA_TONE_ICON: Record<ScorecardDeltaTone, string> = {
  success: "CircleCheck",
  warning: "TriangleAlert",
  danger: "CircleX",
  neutral: "Minus",
};

const MARKER_TONE_CLASS: Record<ScorecardDeltaTone, string> = {
  success: styles.markerSuccess,
  warning: styles.markerWarning,
  danger: styles.markerDanger,
  neutral: styles.markerNeutral,
};

/** Generic link words that do not say where they go. Development warning only. */
const VAGUE_LINK_LABELS = new Set(["view", "more", "view all", "see all", "see more", "click here", "details", "learn more"]);

const sparkPct = (n: number, of: number) => `${(n / of) * 100}%`;

const TREND_TONE_CLASS: Record<ScorecardDeltaTone, string> = {
  success: styles.sparkSuccess,
  warning: styles.sparkWarning,
  danger: styles.sparkDanger,
  neutral: styles.sparkNeutral,
};

/**
 * The tone the delta draws in, from trend, deltaTone and goodWhen. A trend sparkline uses the same
 * answer, so a down trend turns the delta and the chart red together.
 */
export function scorecardTrendTone({
  trend = "neutral",
  deltaTone,
  goodWhen,
}: Pick<ScorecardProps, "trend" | "deltaTone" | "goodWhen">): ScorecardDeltaTone {
  if (deltaTone && trend === "neutral") return deltaTone;
  return resolveDeltaTone(TREND_DIRECTION[trend], deltaTone, goodWhen);
}

/** Closed area under the sparkline polyline, down to the floor of the 100 × 24 box. */
function sparklineArea(points: string): string {
  return `0,${SPARK_H} ${points} ${SPARK_W},${SPARK_H}`;
}

export function Scorecard({
  label,
  value,
  delta,
  trend = "neutral",
  deltaTone,
  goodWhen,
  deltaAppearance = "inline",
  hint,
  size = "md",
  icon,
  iconAppearance = "plain",
  badge,
  badgeTone = "neutral",
  onClick,
  selected,
  selectionRole = "toggle",
  sparkline,
  sparklineVariant = "plain",
  sparklineTone = "chart",
  sparklineCurve = "linear",
  sparklineMarker = false,
  sparklineSummary,
  reference,
  compare,
  highlightLast,
  sparklineDates,
  meter,
  footer,
  appearance = "card",
  fill = false,
  className: userClassName,
  ref,
  ...rest
}: ScorecardProps) {
  const labelId = useId();
  const valueId = useId();
  const badgeId = useId();
  const labelledBy = label ? `${labelId} ${valueId}` : valueId;
  const toggle = onClick && selected !== undefined;
  const deltaIsStatus = Boolean(deltaTone) && trend === "neutral";
  const radio = toggle && selectionRole === "radio";
  // A meter replaces the sparkline. The reference and expressive looks move the chart to the card's foot.
  const showMeter = meterState(meter) !== null;
  const showRichLine = !showMeter && (sparklineVariant === "reference" || sparklineVariant === "expressive") && sparklineLayout(sparkline) !== null;
  const richVisual = showMeter && meter
    ? <ScorecardMeterBar meter={meter} cardLabel={label} />
    : showRichLine && (sparklineVariant === "reference" || sparklineVariant === "expressive")
      ? (
          <ScorecardSparkline
            values={sparkline}
            variant={sparklineVariant}
            reference={reference}
            compare={compare}
            highlightLast={highlightLast}
            dates={sparklineDates}
            summary={sparklineSummary}
          />
        )
      : null;
  const rich = richVisual !== null;
  const sparkCoords = rich ? null : sparklineCoords(sparkline);
  const sparkPoints = rich ? null : sparklinePoints(sparkline);
  const isArea = sparklineVariant === "area";
  const sparkArea = sparkPoints && isArea ? sparklineArea(sparkPoints) : null;
  // Smooth applies to plain and area only (the simple line); linear keeps the polyline it always drew.
  const smoothLine = sparkCoords && sparklineCurve === "smooth" ? smoothPath(sparkCoords) : null;
  const trendTone = sparklineTone === "trend" ? scorecardTrendTone({ trend, deltaTone, goodWhen }) : null;
  const sparkToneClass = trendTone ? TREND_TONE_CLASS[trendTone] : null;
  const markerPoint = sparkCoords && sparklineMarker ? sparkCoords[sparkCoords.length - 1] : null;
  // A whole-card button cannot hold a link or other buttons, so the footer only draws on the article.
  const showFooter = Boolean(footer) && !onClick;
  if (process.env.NODE_ENV !== "production") {
    if (footer && onClick) {
      console.warn(`[agentic-ds-kit] Scorecard "${label}": footer is ignored with onClick; a button cannot hold a link or other buttons.`);
    }
    if (footer?.type === "link" && VAGUE_LINK_LABELS.has(footer.label.trim().toLowerCase())) {
      console.warn(`[agentic-ds-kit] Scorecard "${label}": footer link "${footer.label}" does not say where it goes. Name the place, e.g. "View ${label.toLowerCase()} report".`);
    }
    if ((sparkCoords || showRichLine) && !delta && !hint && !sparklineSummary) {
      console.warn(`[agentic-ds-kit] Scorecard "${label}": a sparkline needs a delta, hint or sparklineSummary so its meaning is not in the picture alone.`);
    }
  }
  const deltaBadge = deltaAppearance === "badge";
  const className = cx(styles.card, styles[size], rich && styles.stacked, showFooter && styles.withActionFooter, appearance === "plain" && styles.plain, fill && styles.fill, onClick && styles.interactive, toggle && selected && styles.selected, userClassName);

  const body = (
    <>
      {label || badge || icon ? (
        <span className={styles.header}>
          {icon ? (
            <span className={cx(styles.leadIcon, iconAppearance === "tinted" && styles.leadIconTinted)} aria-hidden="true">
              <LucideByName name={icon} size={iconAppearance === "tinted" ? 14 : 16} className={styles.leadGlyph} />
            </span>
          ) : null}
          {label ? (
            <span id={labelId} className={styles.label}>
              {label}
            </span>
          ) : null}
          {badge ? (
            <span id={badgeId} className={styles.badgeSlot}>
              <Badge size="sm" tone={badgeTone}>
                {badge}
              </Badge>
            </span>
          ) : null}
        </span>
      ) : null}
      <span id={valueId} className={styles.value}>
        {/* A changed value ticks (rolls) in place; the first render is still. */}
        <NumberRoll text={value} />
      </span>
      {sparkPoints ? (
        (() => {
          const svg = (
            <svg
              className={cx(styles.sparkline, sparkArea && styles.sparkArea, sparkToneClass)}
              viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
              preserveAspectRatio="none"
              {...(sparklineSummary ? { role: "img", "aria-label": sparklineSummary } : { "aria-hidden": true })}
              focusable="false"
            >
              {smoothLine ? (
                <>
                  {isArea ? <path className={styles.sparkFill} d={`${smoothLine} L ${SPARK_W} ${SPARK_H} L 0 ${SPARK_H} Z`} /> : null}
                  <path d={smoothLine} vectorEffect="non-scaling-stroke" />
                </>
              ) : (
                <>
                  {sparkArea ? <polygon className={styles.sparkFill} points={sparkArea} /> : null}
                  <polyline points={sparkPoints} vectorEffect="non-scaling-stroke" />
                </>
              )}
            </svg>
          );
          if (!markerPoint) return svg;
          // The marker is HTML over the stretched SVG, so it stays round at any card width.
          return (
            <span className={styles.sparkWrap}>
              {svg}
              <span
                className={cx(styles.sparkMarker, trendTone && MARKER_TONE_CLASS[trendTone])}
                style={{ left: sparkPct(markerPoint.x, SPARK_W), top: sparkPct(markerPoint.y, SPARK_H) }}
                aria-hidden="true"
              />
            </span>
          );
        })()
      ) : null}
      {delta || hint ? (
        <span className={styles.footer}>
          {delta && deltaIsStatus && deltaTone ? (
            <span className={cx(styles.delta, DELTA_TONE_CLASS[deltaTone], deltaBadge && styles.deltaSoft, deltaBadge && styles[`soft_${deltaTone}`])}>
              <LucideByName name={DELTA_TONE_ICON[deltaTone]} size={16} className={styles.icon} />
              {delta}
            </span>
          ) : delta ? (
            <Delta value={delta} direction={TREND_DIRECTION[trend]} tone={deltaTone} goodWhen={goodWhen} size="sm" appearance={deltaBadge ? "soft" : "plain"} />
          ) : null}
          {hint ? <span className={styles.hint}>{hint}</span> : null}
        </span>
      ) : null}
      {richVisual}
      {showFooter && footer ? (
        footer.type === "link" ? (
          <CardFooter
            className={styles.actionFooter}
            end={
              <Link variant="standalone" href={footer.href} linkAs={footer.linkAs} external={footer.external} aria-describedby={labelId}>
                {footer.label}
              </Link>
            }
          />
        ) : (
          <CardFooter
            className={styles.actionFooter}
            start={
              footer.iconAction ? (
                <Tooltip content={footer.iconAction.label}>
                  <IconButton
                    icon={footer.iconAction.icon}
                    ariaLabel={footer.iconAction.label}
                    size="sm"
                    appearance="ghost"
                    mode="neutral"
                    onClick={footer.iconAction.onClick}
                  />
                </Tooltip>
              ) : null
            }
            end={
              <Button size="sm" appearance="outline" mode="neutral" iconStart={footer.action.iconStart} onClick={footer.action.onClick}>
                {footer.action.label}
              </Button>
            }
          />
        )
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button
        {...rest} {...nisthaAttr("scorecard", rest)}
        ref={ref as Ref<HTMLButtonElement>}
        type="button"
        className={className}
        onClick={onClick}
        aria-labelledby={toggle && badge ? `${labelledBy} ${badgeId}` : labelledBy}
        role={radio ? "radio" : undefined}
        aria-checked={radio ? selected : undefined}
        aria-pressed={toggle && !radio ? selected : undefined}
      >
        {body}
      </button>
    );
  }

  return (
    <article {...rest} {...nisthaAttr("scorecard", rest)} ref={ref} className={className} aria-labelledby={labelledBy}>
      {body}
    </article>
  );
}
