"use client";

import { useId, useRef } from "react";
import { LucideByName } from "../Button/lucideName";
import { AGENT_STATUS_WORD, AgentStatusIcon, type AgentStatus } from "../shared/agentStatus";
import { cx } from "../shared/cx";
import { arrivalProps, useArrivalGlide, useArrivals, useStatusChanges } from "../shared/useArrivals";
import motion from "../shared/motion.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { ShimmerText } from "../ShimmerText";
import type { AgentTrailProps, AgentTrailStep, AgentTrailStepStatus } from "./AgentTrail.types";
import styles from "./AgentTrail.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { AgentTrailProps, AgentTrailStep, AgentTrailStepStatus, AgentTrailVariant } from "./AgentTrail.types";

// The shared agent status marks, so the trail matches AgentOverview and RunDetail.
const MARK_STATUS: Record<AgentTrailStepStatus, AgentStatus> = {
  done: "done",
  running: "running",
  approval: "needs-you",
  pending: "queued",
  failed: "failed",
};

/**
 * The status word; while the step runs it shimmers (kit ShimmerText) and crossfades to plain text
 * when it stops. A statusLabel replaces the word on screen; screen readers still hear the word first.
 */
function statusWord(status: AgentTrailStepStatus, flipClass: string, liveClass: string, srClass: string, label?: string) {
  const word = AGENT_STATUS_WORD[MARK_STATUS[status]];
  const shown = label ?? word;
  return (
    <BlurCrossfade className={flipClass} contentKey={`${status}|${shown}`}>
      {label ? <span className={srClass}>{word}: </span> : null}
      {status === "running" ? <ShimmerText className={liveClass}>{shown}</ShimmerText> : shown}
    </BlurCrossfade>
  );
}

// Pending steps leave the time column empty: the queued marker and muted label already say it.
function meta(step: AgentTrailStep): string | undefined {
  if (step.status === "pending") return undefined;
  if (step.status === "running" || step.status === "approval") return step.timer ?? step.duration;
  return step.duration ?? step.timer;
}

/** A failed step with a later done step (its retry passed) is closed: not open, not current. */
function isOpen(steps: AgentTrailStep[], index: number) {
  const step = steps[index];
  if (step.status === "done") return false;
  if (step.status === "failed") return !steps.slice(index + 1).some((later) => later.status === "done");
  return true;
}

function defaultProgress(steps: AgentTrailStep[]) {
  const open = steps.findIndex((_, index) => isOpen(steps, index));
  return { current: open === -1 ? steps.length : open + 1, total: steps.length };
}

/** A vertical step list for a running agent task: what already happened, what runs now, what is next. */
export function AgentTrail({
  title,
  steps,
  icon,
  tag,
  progress,
  selectedStepId,
  onSelectStep,
  variant = "rail",
  header = true,
  className,
  ref,
  ...rest
}: AgentTrailProps) {
  const titleId = useId();
  const arrived = useArrivals(steps.map((step) => step.id));
  // A step that turns done or failed live draws its check or cross in once; a first load stays still.
  const changed = useStatusChanges(steps.map((step) => [step.id, step.status] as const));
  const draws = (step: AgentTrailStep) => changed.has(step.id) && (step.status === "done" || step.status === "failed");
  const listRef = useRef<HTMLOListElement>(null);
  useArrivalGlide(listRef, arrived);
  const counter = progress ?? defaultProgress(steps);
  const firstOpen = steps.findIndex((_, index) => isOpen(steps, index));
  // The current step is the live one (running or waiting on you), else the failed one no retry has passed.
  const live = steps.find((step) => step.status === "running" || step.status === "approval");
  const currentId = (live ?? steps.find((step, index) => step.status === "failed" && isOpen(steps, index)))?.id;

  return (
    <section
      {...rest}
      {...nisthaAttr("agenttrail", rest)}
      ref={ref}
      className={cx(styles.trail, variant === "list" && styles.listTrail, className)}
      aria-labelledby={header ? titleId : undefined}
      aria-label={header ? undefined : title}
    >
      {header ? (
        <header className={styles.header}>
          <div className={styles.titleRow}>
            {icon ? <LucideByName name={icon} size={16} className={styles.titleIcon} /> : null}
            <h3 id={titleId} className={styles.title}>
              {title}
            </h3>
            {tag ? <span className={styles.tag}>{tag}</span> : null}
          </div>
          <span className={styles.counter} aria-label={`Step ${counter.current} of ${counter.total}`}>
            {variant === "list" ? `${counter.current} of ${counter.total}` : `${counter.current}/${counter.total}`}
          </span>
        </header>
      ) : null}
      {variant === "list" ? (
        <ol ref={listRef} className={styles.list}>
          {steps.map((step) => {
            const word = AGENT_STATUS_WORD[MARK_STATUS[step.status]];
            // Done shows its time; every other step shows its status word. The word is always in the name.
            const shown = step.status === "done" ? step.duration ?? step.timer : word;
            const inner = (
              <>
                <span className={styles.listMarker}>
                  <BlurCrossfade className={styles.flip} contentKey={step.status}>
                    <AgentStatusIcon status={MARK_STATUS[step.status]} size={16} className={draws(step) ? motion.strokeDraw : undefined} />
                  </BlurCrossfade>
                </span>
                <span className={styles.listText}>
                  <span className={styles.label}>{step.label}</span>
                  {step.sublabel ? <span className={styles.listSublabel}>{step.sublabel}</span> : null}
                </span>
                {step.status === "done" ? <span className={styles.srOnly}>, {word}</span> : null}
                {shown ? (
                  <span className={step.status === "done" ? styles.meta : styles.listWord}>
                    <span className={styles.srOnly}>, </span>
                    <BlurCrossfade className={styles.flip} contentKey={`${step.status}|${shown}`}>
                      {step.status === "running" ? <ShimmerText className={styles.liveWord}>{shown}</ShimmerText> : shown}
                    </BlurCrossfade>
                  </span>
                ) : null}
              </>
            );
            return (
              <li
                key={step.id}
                className={cx(styles.listStep, styles[step.status])}
                aria-current={step.id === currentId ? "step" : undefined}
                {...arrivalProps(arrived, step.id)}
              >
                {onSelectStep ? (
                  <button
                    type="button"
                    className={cx(styles.listRow, styles.listButton, step.id === selectedStepId && styles.selected)}
                    aria-pressed={step.id === selectedStepId}
                    onClick={() => onSelectStep(step.id === selectedStepId ? null : step.id)}
                  >
                    {inner}
                  </button>
                ) : (
                  <div className={styles.listRow}>{inner}</div>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
      <ol ref={listRef} className={styles.steps}>
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          const value = meta(step);
          // The line out of a step is strong while the trail behind it is finished.
          const lineDone = firstOpen === -1 || index < firstOpen + 1;
          return (
            <li
              key={step.id}
              className={cx(styles.step, styles[step.status])}
              {...arrivalProps(arrived, step.id)}
              aria-current={step.id === currentId ? "step" : undefined}
            >
              <div className={styles.rail} aria-hidden="true">
                <span className={styles.marker}>
                  <BlurCrossfade className={styles.flip} contentKey={step.status}>
                    <AgentStatusIcon status={MARK_STATUS[step.status]} size={16} className={draws(step) ? motion.strokeDraw : undefined} />
                  </BlurCrossfade>
                </span>
                {last ? null : <span className={cx(styles.line, lineDone && styles.lineDone)} />}
              </div>
              {onSelectStep ? (
                <div className={cx(styles.body, last && styles.bodyLast)}>
                  <button
                    type="button"
                    className={cx(styles.select, step.id === selectedStepId && styles.selected)}
                    aria-pressed={step.id === selectedStepId}
                    onClick={() => onSelectStep(step.id === selectedStepId ? null : step.id)}
                  >
                    <span className={styles.row}>
                      <span className={styles.label}>{step.label}</span>
                      {value ? <span className={styles.meta}>{value}</span> : null}
                    </span>
                    <span className={cx(styles.status, styles.statusBlock)}>
                      <span className={styles.srOnly}>, </span>
                      {statusWord(step.status, styles.flip, styles.liveWord, styles.srOnly, step.statusLabel)}
                    </span>
                    {step.sublabel ? <span className={cx(styles.sublabel, styles.sublabelBlock)}>{step.sublabel}</span> : null}
                  </button>
                  {step.detail ? <div className={styles.detail}>{step.detail}</div> : null}
                </div>
              ) : (
                <div className={cx(styles.body, last && styles.bodyLast)}>
                  <div className={styles.row}>
                    <span className={styles.label}>{step.label}</span>
                    {value ? <span className={styles.meta}>{value}</span> : null}
                  </div>
                  <p className={styles.status}>
                    {statusWord(step.status, styles.flip, styles.liveWord, styles.srOnly, step.statusLabel)}
                  </p>
                  {step.sublabel ? <p className={styles.sublabel}>{step.sublabel}</p> : null}
                  {step.detail ? <div className={styles.detail}>{step.detail}</div> : null}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      )}
    </section>
  );
}
