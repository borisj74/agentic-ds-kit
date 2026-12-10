"use client";

import { useId, useState, type FormEvent } from "react";
import { Bot, CircleCheck, Compass, Square } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { AlertDialog } from "../AlertDialog";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Input } from "../Input";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import type { AgentSteeringProps, AgentSteeringStatus } from "./AgentSteering.types";
import { LoadError } from "../LoadError";
import styles from "./AgentSteering.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { nisthaAttr } from "../shared/inspect";

export type { AgentSteeringProps, AgentSteeringStatus } from "./AgentSteering.types";

const STATUS_LABEL: Record<AgentSteeringStatus, string> = {
  running: "Running",
  paused: "Paused",
  stopped: "Stopped",
  done: "Done",
};

/** Redirect, pause or stop an agent while it runs. Not DecisionCard (the agent asks) or AgentPlan (before the run). */
export function AgentSteering({
  name,
  meta,
  status = "running",
  elapsed,
  value = "",
  onValueChange,
  onSteer,
  sendAppearance = "solid",
  sending = false,
  applied,
  error,
  onRetry,
  suggestions = [],
  onPause,
  pauseNote,
  onResume,
  onStop,
  stopConfirm,
  stoppedNote,
  onOpenTrail,
  loading = false,
  className,
  ref,
  ...rest
}: AgentSteeringProps) {
  const nameId = useId();
  const inputId = useId();
  const pauseNoteId = useId();
  const [confirming, setConfirming] = useState(false);
  const finished = status === "done";
  const showPauseNote = Boolean(pauseNote) && status === "running";

  const header = (
    <header className={styles.header}>
      <span className={styles.agentIcon} aria-hidden="true">
        <Bot size={16} strokeWidth={ICON_STROKE} />
      </span>
      <div className={styles.heading}>
        <h3 id={nameId} className={styles.name}>
          {name}
        </h3>
        {meta ? <p className={styles.meta}>{meta}</p> : null}
      </div>
      <span className={cx(styles.status, styles[`status-${status}`])}>
        <span className={styles.dot} aria-hidden="true" />
        <BlurCrossfade contentKey={`${status}|${STATUS_LABEL[status]}`}>
          {STATUS_LABEL[status]}
        </BlurCrossfade>
      </span>
      {elapsed ? (
        <span className={styles.elapsed} role="timer" aria-live="off">
          {elapsed}
        </span>
      ) : null}
    </header>
  );

  if (loading) {
    return (
      <section {...rest} {...nisthaAttr("agentsteering", rest)} ref={ref} className={cx(styles.card, className)} aria-busy="true" aria-label={`${name}, loading`}>
        <div className={styles.header}>
          <Skeleton shape="circle" width="calc(var(--space-6) + var(--space-1))" />
          <div className={styles.heading}>
            <Skeleton width="50%" size="sm" />
            <Skeleton width="30%" size="sm" />
          </div>
        </div>
        <Skeleton shape="rect" width="100%" height="var(--space-10)" />
      </section>
    );
  }

  if (status === "stopped") {
    return (
      <section {...rest} {...nisthaAttr("agentsteering", rest)} ref={ref} className={cx(styles.card, className)} aria-labelledby={nameId}>
        {header}
        {stoppedNote || onOpenTrail ? (
          <CardFooter
            className={styles.footer}
            start={
              stoppedNote ? (
                <p className={styles.stopped}>
                  <Square size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                  {stoppedNote}
                </p>
              ) : null
            }
            end={
              onOpenTrail ? (
                <Button size="sm" appearance="ghost" mode="neutral" iconStart="ArrowRight" onClick={onOpenTrail}>
                  Open trail
                </Button>
              ) : null
            }
          />
        ) : null}
      </section>
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = value.trim();
    if (!text || sending || finished) return;
    onSteer?.(text);
  }

  function stop() {
    if (stopConfirm) setConfirming(true);
    else onStop?.();
  }

  const placeholder = finished
    ? "Run finished · steering is off"
    : status === "paused"
      ? "Add a note before resuming…"
      : applied
        ? "Steer again…"
        : `Redirect ${name}`;

  return (
    <section {...rest} {...nisthaAttr("agentsteering", rest)} ref={ref} className={cx(styles.card, className)} aria-labelledby={nameId} aria-busy={sending || undefined}>
      {header}

      {applied && !error ? (
        <p className={styles.applied} role="status">
          <CircleCheck size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Steering applied · {applied}
        </p>
      ) : null}

      {/* The composer and its quick steers group at 8; the card puts 16 around them. */}
      <div className={styles.steerGroup}>
        <form className={styles.composer} onSubmit={submit} aria-busy={sending || undefined}>
          <Input
            id={inputId}
            className={styles.input}
            ariaLabel={`Steer ${name}`}
            placeholder={placeholder}
            iconStart={Compass}
            value={value}
            // Sending locks the field but keeps its text readable (read-only, not disabled).
            disabled={finished}
            readOnly={sending}
            onChange={(next) => onValueChange?.(next)}
          />
          <Button
            type="submit"
            appearance={sendAppearance}
            mode="primary"
            iconStart={sending ? "LoaderCircle" : "Send"}
            ariaLabel={sending ? "Sending steer" : "Send steer"}
            className={sending ? styles.spin : undefined}
            disabled={finished || (!value.trim() && !sending)}
          />
        </form>

        {error ? (
          <LoadError size="sm" message={error} onRetry={onRetry} />
        ) : null}

        {/* A finished run keeps its quick steers in view, disabled, like the rest of the controls.
            Soft, not outline, so they read apart from Pause and Stop below. */}
        {suggestions.length ? (
          <ul className={styles.suggestions} aria-label="Quick steers">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>
                <Button
                  size="sm"
                  appearance="soft"
                  mode="neutral"
                  disabled={finished || status !== "running" || sending}
                  onClick={() => onValueChange?.(suggestion)}
                >
                  {suggestion}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <CardFooter
        className={styles.footer}
        start={
          // A running card with a pauseNote says what Pause does, beside it; otherwise the Enter hint.
          showPauseNote ? (
            <p id={pauseNoteId} className={styles.hint}>
              {pauseNote}
            </p>
          ) : finished ? null : (
            <span className={cx(styles.hint, styles.hintKey)} aria-hidden="true">
              steer with ⏎
            </span>
          )
        }
        end={
          <>
            {status === "paused" ? (
              <Button size="sm" appearance="outline" mode="neutral" iconStart="Play" onClick={onResume}>
                Resume
              </Button>
            ) : (
              <Button
                size="sm"
                appearance="outline"
                mode="neutral"
                iconStart="Pause"
                disabled={finished}
                aria-describedby={showPauseNote ? pauseNoteId : undefined}
                onClick={onPause}
              >
                Pause
              </Button>
            )}
            <Button size="sm" appearance="outline" mode="danger" iconStart="Square" disabled={finished} onClick={stop}>
              Stop
            </Button>
          </>
        }
      />

      {stopConfirm ? (
        <AlertDialog
          open={confirming}
          title={stopConfirm.title}
          description={stopConfirm.description}
          cancelLabel="Keep running"
          actionLabel="Stop run"
          actionVariant="danger"
          onCancel={() => setConfirming(false)}
          onAction={() => {
            setConfirming(false);
            onStop?.();
          }}
        />
      ) : null}
    </section>
  );
}
