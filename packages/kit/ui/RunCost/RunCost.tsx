"use client";

import { useId, useState } from "react";
import { CircleCheck, CirclePause, Gauge, TriangleAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Meter } from "../Meter";
import { NumberTransition } from "../NumberTransition";
import { ShimmerText } from "../ShimmerText";
import { Tooltip } from "../Tooltip";
import { cx } from "../shared/cx";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import { actionsFor, amountsText, announcementFor, crossedTick, formatAmount, pausedAtCap, sharePercent, sharedDecimals, tickPercent } from "./runCost.logic";
import type { RunCostProps, RunCostStatus } from "./RunCost.types";
import styles from "./RunCost.module.css";

export type { RunCostProps, RunCostStatus } from "./RunCost.types";

// The state words and announcements come from KitLabels (running, paused, runDone, runNearCap,
// runPausedAtCap, runCapRaised, runPausesAt). The title and button words stay in-component English,
// like ContextWindow's "Trim oldest".
const TITLE = "Run cost";
const RAISE_CAP = "Raise cap";
const PAUSE = "Pause";
const RESUME = "Resume";

interface CrossTrack {
  /** The share this render was worked out for. Starts at the first share, so first load never pulses. */
  share: number;
  /** Bumped once per crossing of the tick; keys the pulse so each crossing plays it once. */
  pulses: number;
}

interface AnnounceTrack {
  /** The status and cap this render was worked out for. Start as the first ones, so first load is silent. */
  status: RunCostStatus;
  cap: number;
  /** Live region text: only near cap, paused at cap and cap raised. */
  text: string;
}

/** What one agent run has spent against its cap, live. Built on kit Meter, NumberTransition, ShimmerText and Tooltip. */
export function RunCost({
  spent,
  cap,
  pauseAt = 80,
  unit = "credits",
  currency,
  status = "running",
  onRaiseCap,
  onPause,
  onResume,
  className,
  ref,
  ...rest
}: RunCostProps) {
  const labels = useKitLabels();
  const titleId = useId();
  const share = sharePercent(spent, cap);
  const tick = tickPercent(pauseAt);
  const warn = status === "near-cap" || status === "paused";
  const atCap = pausedAtCap(status, share, tick);
  const digits = sharedDecimals(spent, cap);

  // Worked out during render, so the pulse lands in the same commit as the new fill.
  const [cross, setCross] = useState<CrossTrack>({ share, pulses: 0 });
  if (cross.share !== share) {
    setCross({ share, pulses: cross.pulses + (crossedTick(cross.share, share, tick) ? 1 : 0) });
  }

  const [announce, setAnnounce] = useState<AnnounceTrack>({ status, cap, text: "" });
  if (announce.status !== status || announce.cap !== cap) {
    const next = announcementFor(announce, { status, cap });
    const capText = currency ? formatAmount(cap, currency) : `${formatAmount(cap, undefined, digits)} ${unit}`;
    setAnnounce({
      status,
      cap,
      text:
        next?.kind === "cap-raised"
          ? labels.runCapRaised(capText)
          : next?.kind === "near-cap"
            ? labels.runNearCap
            : next?.kind === "paused"
              ? atCap
                ? labels.runPausedAtCap
                : labels.paused
              : announce.text,
    });
  }

  const actions = actionsFor(status);
  const showPause = actions.pause && Boolean(onPause);
  const showResume = actions.resume && Boolean(onResume);
  const showRaise = actions.raise && Boolean(onRaiseCap);
  const amounts = amountsText(spent, cap, unit, currency);

  return (
    <section
      {...rest}
      {...nisthaAttr("runcost", rest)}
      ref={ref}
      className={cx(styles.card, warn && styles.warn, className)}
      aria-labelledby={titleId}
    >
      <header className={styles.header}>
        <Gauge size={16} strokeWidth={ICON_STROKE} className={styles.icon} aria-hidden="true" />
        <h3 id={titleId} className={styles.title}>
          {TITLE}
        </h3>
        <span className={styles.state} data-status={status}>
          {status === "running" ? <ShimmerText size="sm">{labels.running}</ShimmerText> : null}
          {status === "near-cap" ? (
            <>
              <TriangleAlert size={12} className={styles.metaIcon} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {labels.runNearCap}
            </>
          ) : null}
          {status === "paused" ? (
            <>
              <CirclePause size={12} className={styles.metaIcon} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {labels.paused}
            </>
          ) : null}
          {status === "done" ? (
            <>
              <CircleCheck size={12} className={styles.metaIcon} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {labels.runDone}
            </>
          ) : null}
        </span>
      </header>

      {/* aria-hidden: the Meter's name carries the amounts, and NumberTransition's own live region would
          read every tick of spend aloud. */}
      <p className={styles.figures} aria-hidden="true">
        <NumberTransition className={styles.spent} value={spent} format={(value) => formatAmount(Number(value), currency, digits)} />
        <span className={styles.of}>{currency ? `/ ${formatAmount(cap, currency)}` : `/ ${formatAmount(cap, undefined, digits)} ${unit}`}</span>
        <span className={styles.percent}>{Math.round(share)}%</span>
      </p>

      <div className={styles.bar}>
        <Meter
          size="md"
          value={share}
          intent={warn ? "warning" : undefined}
          label={`${TITLE}: ${amounts}. ${labels.runPausesAt(tick)}`}
        />
        <span className={styles.tickSlot} style={{ insetInlineStart: `${tick}%` }} aria-hidden="true" data-tick={tick}>
          <Tooltip content={labels.runPausesAt(tick)}>
            <span className={styles.tickHit}>
              <span className={styles.tick} />
              {cross.pulses > 0 ? <span key={cross.pulses} className={styles.pulse} data-pulse={cross.pulses} /> : null}
            </span>
          </Tooltip>
        </span>
      </div>

      {atCap ? <p className={styles.pausedNote}>{labels.runPausedAtCap}</p> : null}

      {showPause || showResume || showRaise ? (
        <CardFooter
          className={styles.footer}
          end={
            <>
              {showPause ? (
                <Button size="sm" appearance="ghost" mode="neutral" iconStart="Pause" onClick={onPause}>
                  {PAUSE}
                </Button>
              ) : null}
              {showResume ? (
                <Button size="sm" appearance="ghost" mode="neutral" iconStart="Play" onClick={onResume}>
                  {RESUME}
                </Button>
              ) : null}
              {showRaise ? (
                <Button size="sm" appearance="outline" mode="neutral" iconStart="CirclePlus" onClick={onRaiseCap}>
                  {RAISE_CAP}
                </Button>
              ) : null}
            </>
          }
        />
      ) : null}
      {/* One polite region: only near cap, paused at cap and cap raised, on live changes. Never each spend tick. */}
      <span className={styles.srOnly} role="status">
        {announce.text}
      </span>
    </section>
  );
}
