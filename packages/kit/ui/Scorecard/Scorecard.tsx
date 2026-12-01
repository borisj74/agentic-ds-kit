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
  ScorecardReference,
  ScorecardMeter,
  ScorecardMeterDirection,
} from "./Scorecard.types";

const SPARK_W = 100;
const SPARK_H = 24;

/** Polyline points for the sparkline in a 100 × 24 box, or null with fewer than two finite values. */
export function sparklinePoints(values: number[] | undefined): string | null {
  const finite = (values ?? []).filter((v) => Number.isFinite(v));
  if (finite.length < 2) return null;
  const min = Math.min(...finite);
  const max = Math.max(...finite);
  const span = max - min || 1;
  const step = SPARK_W / (finite.length - 1);
  return finite
    .map((v, i) => {
      const x = i * step;
      // Flat series sit in the middle; otherwise 1 unit of headroom so the stroke is not clipped.
      const y = max === min ? SPARK_H / 2 : 1 + (SPARK_H - 2) * (1 - (v - min) / span);
      return `${Math.round(x * 100) / 100},${Math.round(y * 100) / 100}`;
    })
    .join(" ");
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
  reference,
  compare,
  highlightLast,
  sparklineDates,
  meter,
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
          />
        )
      : null;
  const rich = richVisual !== null;
  const sparkPoints = rich ? null : sparklinePoints(sparkline);
  const sparkArea = sparkPoints && sparklineVariant === "area" ? sparklineArea(sparkPoints) : null;
  const sparkToneClass = sparklineTone === "trend" ? TREND_TONE_CLASS[scorecardTrendTone({ trend, deltaTone, goodWhen })] : null;
  const deltaBadge = deltaAppearance === "badge";
  const className = cx(styles.card, styles[size], rich && styles.stacked, appearance === "plain" && styles.plain, fill && styles.fill, onClick && styles.interactive, toggle && selected && styles.selected, userClassName);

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
        <svg
          className={cx(styles.sparkline, sparkArea && styles.sparkArea, sparkToneClass)}
          viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {sparkArea ? <polygon className={styles.sparkFill} points={sparkArea} /> : null}
          <polyline points={sparkPoints} vectorEffect="non-scaling-stroke" />
        </svg>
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
