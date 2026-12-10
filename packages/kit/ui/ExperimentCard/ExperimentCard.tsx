"use client";

import { useId, useRef, useState } from "react";
import { AlertDialog } from "../AlertDialog";
import { Avatar } from "../Avatar";
import type { AvatarTone } from "../Avatar/Avatar.types";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Delta } from "../Delta";
import type { DeltaDirection } from "../Delta/Delta.types";
import { Meter } from "../Meter";
import { Skeleton } from "../Skeleton";
import { LoadError } from "../LoadError";
import { cx } from "../shared/cx";
import type { ExperimentCardProps, ExperimentVariant } from "./ExperimentCard.types";
import styles from "./ExperimentCard.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { ExperimentCardProps, ExperimentVariant, ExperimentStatus } from "./ExperimentCard.types";

const LETTERS = "ABCDEFGHIJ";
/** The confidence most teams wait for; the confidence bar marks it. */
const CONFIDENCE_TARGET = 95;

/** The control (first variant) is neutral, B is info, C and beyond accent. Tone tells variants apart; it is not a status. */
function letterTone(index: number): AvatarTone {
  return index === 0 ? "neutral" : index === 1 ? "info" : "accent";
}

/** The leading number of a formatted value: "4.6%" → 4.6, "1,204 orders" → 1204. Anything else → undefined. */
function leadingNumber(value: string | undefined): number | undefined {
  if (value == null) return undefined;
  const match = /^\s*([-−]?)(\d[\d,]*(?:\.\d+)?)/.exec(value);
  if (!match) return undefined;
  const number = Number(match[2].replace(/,/g, ""));
  if (!Number.isFinite(number)) return undefined;
  return match[1] ? -number : number;
}

/** Lift against the control, as Delta wants it: "+12.2%" up, "−3.0%" down, "0.0%" flat. */
function liftAgainst(value: number | undefined, control: number | undefined): { value: string; direction: DeltaDirection } | undefined {
  if (value === undefined || control === undefined || control === 0) return undefined;
  const lift = Math.round(((value - control) / Math.abs(control)) * 1000) / 10;
  if (lift === 0) return { value: "0.0%", direction: "flat" };
  return { value: `${lift > 0 ? "+" : "−"}${Math.abs(lift).toFixed(1)}%`, direction: lift > 0 ? "up" : "down" };
}

/**
 * A compact A/B or A/B/n experiment, drawn as a race: each variant is a row with its letter, value, lift against
 * the control (the first variant) and a bar sized against the best value. Then a confidence bar and one decision.
 * Ship and Stop confirm with a kit AlertDialog. The winner is a word badge, not colour alone.
 */
export function ExperimentCard({
  name,
  metricLabel,
  status,
  variants,
  dates,
  confidenceNote,
  confidence,
  onView,
  onShip,
  onStop,
  onStart,
  onEdit,
  onExtend,
  extendLabel = "Extend 7 days",
  loading = false,
  error,
  onRetry,
  className,
  ref,
  ...rest
}: ExperimentCardProps) {
  const titleId = useId();
  const [confirm, setConfirm] = useState<"ship" | "stop" | null>(null);
  const shipRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const winnerIndex = variants.findIndex((variant) => variant.isWinner);
  const winner = winnerIndex >= 0 ? variants[winnerIndex] : undefined;
  const inconclusive = status === "concluded" && !winner;
  const running = status === "running";
  const badge: { tone: BadgeTone; label: string } =
    running
      ? { tone: "info", label: "Running" }
      : status === "draft"
        ? { tone: "neutral", label: "Draft" }
        : status === "stopped"
          ? { tone: "neutral", label: "Stopped" }
          : inconclusive
            ? { tone: "warning", label: "Inconclusive" }
            : { tone: "success", label: "Concluded" };

  const closeConfirm = () => {
    const back = confirm === "ship" ? shipRef.current : stopRef.current;
    setConfirm(null);
    requestAnimationFrame(() => back?.focus());
  };

  if (loading) {
    return (
      <article {...rest} {...nisthaAttr("experimentcard", rest)} ref={ref} className={cx(styles.card, className)} aria-busy="true" aria-label={name}>
        <div className={styles.loadingHead}>
          <Skeleton width="50%" />
          <Skeleton width="20%" />
        </div>
        <div className={styles.variants}>
          <Skeleton shape="rect" width="100%" height="var(--space-10)" />
          <Skeleton shape="rect" width="100%" height="var(--space-10)" />
        </div>
        <Skeleton shape="rect" width="100%" height="var(--space-12)" />
      </article>
    );
  }

  const winnerLetter = winner ? LETTERS[winnerIndex] : "";
  const numbers = variants.map((variant) => leadingNumber(variant.value));
  const control = numbers[0];
  const best = Math.max(0, ...numbers.filter((number): number is number => number !== undefined));
  const confidencePercent = typeof confidence === "number" && Number.isFinite(confidence) ? Math.min(Math.max(confidence, 0), 1) * 100 : undefined;
  const meta = dates ? `${metricLabel} · ${dates}` : metricLabel;
  const hasActions = running
    ? Boolean(onStop || onView)
    : status === "draft"
      ? Boolean(onEdit || onStart)
      : status === "concluded"
        ? Boolean(onView || (winner && onShip) || (inconclusive && onExtend))
        : Boolean(onView);

  return (
    <article {...rest} {...nisthaAttr("experimentcard", rest)} ref={ref} className={cx(styles.card, className)} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h3 id={titleId} className={styles.title}>
            {name}
          </h3>
          {!error ? (
            <Badge tone={badge.tone} size="sm">
              {badge.label}
            </Badge>
          ) : null}
        </div>
        {!error ? <p className={styles.meta}>{meta}</p> : null}
      </header>

      {error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : (
        <>
          <ul className={styles.variants} aria-label={`${metricLabel} by variant`}>
            {variants.map((variant, index) => {
              const number = numbers[index];
              return (
                <VariantRow
                  key={variant.id}
                  variant={variant}
                  index={index}
                  letter={LETTERS[index] ?? String(index + 1)}
                  running={running}
                  concluded={status === "concluded"}
                  lift={index === 0 ? undefined : liftAgainst(number, control)}
                  bar={number !== undefined && number >= 0 && best > 0 ? (number / best) * 100 : undefined}
                />
              );
            })}
          </ul>

          {confidenceNote || confidencePercent !== undefined ? (
            <div className={styles.confidence}>
              {confidenceNote ? <p className={styles.note}>{confidenceNote}</p> : null}
              {confidencePercent !== undefined ? (
                <Meter value={confidencePercent} size="sm" intent="neutral" target={CONFIDENCE_TARGET} label="Confidence" />
              ) : null}
            </div>
          ) : null}

          <CardFooter
            className={styles.footer}
            end={
              !hasActions ? null : running ? (
                <>
                  {onStop ? (
                    <Button ref={stopRef} size="sm" appearance="ghost" mode="neutral" iconStart="Square" onClick={() => setConfirm("stop")}>
                      Stop
                    </Button>
                  ) : null}
                  {onView ? (
                    <Button size="sm" appearance="outline" mode="neutral" onClick={onView}>
                      View
                    </Button>
                  ) : null}
                </>
              ) : status === "draft" ? (
                <>
                  {onEdit ? (
                    <Button size="sm" appearance="ghost" mode="neutral" onClick={onEdit}>
                      Edit
                    </Button>
                  ) : null}
                  {onStart ? (
                    <Button size="sm" appearance="outline" mode="neutral" iconStart="Play" onClick={onStart}>
                      Start
                    </Button>
                  ) : null}
                </>
              ) : status === "concluded" ? (
                <>
                  {onView ? (
                    <Button size="sm" appearance="ghost" mode="neutral" onClick={onView}>
                      View
                    </Button>
                  ) : null}
                  {winner && onShip ? (
                    <Button ref={shipRef} size="sm" onClick={() => setConfirm("ship")}>
                      Ship winner
                    </Button>
                  ) : inconclusive && onExtend ? (
                    <Button size="sm" appearance="outline" mode="neutral" onClick={onExtend}>
                      {extendLabel}
                    </Button>
                  ) : null}
                </>
              ) : onView ? (
                <Button size="sm" appearance="outline" mode="neutral" onClick={onView}>
                  View
                </Button>
              ) : null
            }
          />
        </>
      )}

      {winner && onShip ? (
        <AlertDialog
          open={confirm === "ship"}
          title={`Ship variant ${winnerLetter} to everyone?`}
          description={`The experiment ends and all traffic gets ${winner.label}. You can roll back from Releases.`}
          cancelLabel="Cancel"
          actionLabel={`Ship ${winnerLetter}`}
          onCancel={closeConfirm}
          onAction={() => {
            setConfirm(null);
            onShip(winner.id);
          }}
        />
      ) : null}
      {onStop ? (
        <AlertDialog
          open={confirm === "stop"}
          title={`Stop “${name}”?`}
          description="Traffic goes back to the control and the results so far are kept. You can't resume a stopped experiment."
          cancelLabel="Keep running"
          actionLabel="Stop experiment"
          actionVariant="danger"
          onCancel={closeConfirm}
          onAction={() => {
            setConfirm(null);
            onStop();
          }}
        />
      ) : null}
    </article>
  );
}

function VariantRow({
  variant,
  index,
  letter,
  running,
  concluded,
  lift,
  bar,
}: {
  variant: ExperimentVariant;
  index: number;
  letter: string;
  running: boolean;
  concluded: boolean;
  lift: { value: string; direction: DeltaDirection } | undefined;
  bar: number | undefined;
}) {
  const isControl = index === 0;
  // The leader's bar is brand (Meter's default); every other bar is neutral ink.
  const leads = Boolean(variant.isWinner || (running && variant.isLeading));
  return (
    <li className={cx(styles.variant, variant.isWinner && styles.variantWinner)}>
      <div className={styles.variantRow}>
        <Avatar name={`Variant ${letter}`} initials={letter} size="sm" shape="square" tone={letterTone(index)} aria-hidden="true" />
        <span className={styles.variantText}>
          <span className={styles.variantLabel}>
            <span className={styles.srOnly}>Variant {letter}: </span>
            {variant.label}
            {variant.isWinner ? (
              <Badge tone="success" size="sm">
                Winner
              </Badge>
            ) : variant.isLeading && running ? (
              <Badge tone="neutral" size="sm" appearance="outline">
                Leading
              </Badge>
            ) : null}
          </span>
          {/* The baseline is said in words under every name: "control · 50%", "+12.2% vs control · 50%". */}
          <span className={styles.lift}>
            {isControl ? (
              "control · "
            ) : lift ? (
              <>
                <Delta value={lift.value} direction={lift.direction} size="sm" tone={concluded && variant.isWinner ? "success" : "neutral"} />
                {" vs control · "}
              </>
            ) : null}
            {`${variant.traffic}%`}
            <span className={styles.srOnly}> of traffic</span>
          </span>
        </span>
        <span className={styles.value}>
          {variant.value ?? (
            <>
              <span aria-hidden="true">–</span>
              <span className={styles.srOnly}>no data yet</span>
            </>
          )}
        </span>
      </div>
      {/* The value is already said in words, so the bar is drawing only. */}
      {bar !== undefined ? (
        <Meter className={styles.bar} value={bar} size="sm" intent={leads ? undefined : "neutral"} aria-hidden="true" />
      ) : null}
    </li>
  );
}
