"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { GitBranch } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { Pagination } from "../Pagination";
import { BlurCrossfade } from "../BlurCrossfade";
import { AgentStatusIcon, type AgentStatus } from "../shared/agentStatus";
import { cx } from "../shared/cx";
import { KitLabelsProvider, type KitLabels } from "../shared/labels";
import { arrivalProps, useArrivalGlide, useArrivals, useStatusChanges } from "../shared/useArrivals";
import motion from "../shared/motion.module.css";
import { nisthaAttr } from "../shared/inspect";
import type { AgentCheckpoint, AgentCheckpointStatus, AgentCheckpointsProps } from "./AgentCheckpoints.types";
import { attemptView, CHECKPOINT_WORD, canRewind, clampAttempt, progressOf } from "./agentCheckpoints.logic";
import styles from "./AgentCheckpoints.module.css";

export type { AgentCheckpoint, AgentCheckpointAttempt, AgentCheckpointStatus, AgentCheckpointsProps } from "./AgentCheckpoints.types";

// The shared agent status marks, so a checkpoint reads like an AgentTrail step.
const MARK_STATUS: Record<AgentCheckpointStatus, AgentStatus> = {
  done: "done",
  running: "running",
  failed: "failed",
  stopped: "queued",
  pending: "queued",
};

// The pager is kit Pagination (compact); these existing keys make it speak in attempts.
const ATTEMPT_LABELS: Partial<KitLabels> = {
  pagination: "Attempts",
  previousPage: "Previous attempt",
  nextPage: "Next attempt",
  pageOf: (page, count) => `Attempt ${page} of ${count}`,
  pageStatus: (page, count) => `Attempt ${page} of ${count}`,
};

const CONFIRM_TEXT = "Start a new attempt from this checkpoint? The current attempt stays visible, faded.";

/** The time column: the live timer while running, the final time once finished. */
function timeOf(step: AgentCheckpoint) {
  if (step.status === "pending") return undefined;
  if (step.status === "running") return step.timer ?? step.duration;
  return step.duration ?? step.timer;
}

/** The word on the right: failed, stopped and pending say it; done and running let the time speak. */
function wordOf(step: AgentCheckpoint) {
  return step.status === "failed" || step.status === "stopped" || step.status === "pending" ? CHECKPOINT_WORD[step.status] : undefined;
}

/** Safe id part from a step id. */
function idPart(id: string) {
  return id.replace(/[^\w-]/g, "_");
}

/** A run timeline where each step is a checkpoint you can rewind to. The attempt it replaced stays visible, faded, under the branch point. */
export function AgentCheckpoints({
  title,
  icon,
  tag,
  attempts,
  attempt,
  defaultAttempt,
  onAttemptChange,
  onRewind,
  className,
  ref,
  ...rest
}: AgentCheckpointsProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const count = attempts.length;

  // Uncontrolled: follow the newest attempt until the pager picks one; a new attempt brings it to the front again.
  const [picked, setPicked] = useState<number | undefined>(defaultAttempt);
  const [seenCount, setSeenCount] = useState(count);
  const [switches, setSwitches] = useState(0);
  if (seenCount !== count) {
    setSeenCount(count);
    if (count > seenCount) {
      setPicked(undefined);
      setSwitches(0);
    }
  }
  const controlled = typeof attempt === "number";
  const shown = clampAttempt(controlled ? attempt : picked, count);
  const shownAttempt = attempts[shown];
  const view = attemptView(attempts, shown);
  const latest = shown === count - 1;

  // Live motion only: rows, attempts and status flips that change after the first render.
  const allSteps = attempts.flatMap((a) => a.steps);
  const arrived = useArrivals(allSteps.map((step) => step.id));
  const arrivedAttempts = useArrivals(attempts.map((a) => a.id));
  const changed = useStatusChanges(allSteps.map((step) => [step.id, step.status] as const));
  const listRef = useRef<HTMLOListElement>(null);
  useArrivalGlide(listRef, arrived);
  const branchLive = Boolean(shownAttempt && arrivedAttempts.has(shownAttempt.id));

  // The inline Rewind confirm: one open at a time, focus moves in and comes back to its Rewind button.
  const [confirmFor, setConfirmFor] = useState<string | null>(null);
  const focusBack = useRef<string | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const rewindId = (stepId: string) => `${baseId}-rewind-${idPart(stepId)}`;

  useEffect(() => {
    if (confirmFor) confirmRef.current?.focus();
  }, [confirmFor]);

  // After the confirm closes, focus goes back to its Rewind button (runs after every render, acts once).
  useEffect(() => {
    if (!focusBack.current) return;
    rootRef.current?.ownerDocument.getElementById(rewindId(focusBack.current))?.focus();
    focusBack.current = null;
  });

  function closeConfirm() {
    if (!confirmFor) return;
    focusBack.current = confirmFor;
    setConfirmFor(null);
  }

  function confirmRewind(stepId: string) {
    focusBack.current = stepId;
    setConfirmFor(null);
    onRewind?.(stepId);
  }

  function confirmKeys(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeConfirm();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
    if (buttons.length === 0) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function pickAttempt(page: number) {
    const index = page - 1;
    if (index === shown) return;
    setConfirmFor(null);
    setSwitches((n) => n + 1);
    if (!controlled) setPicked(index);
    onAttemptChange?.(index);
  }

  const rows = view.rows;
  const counter = progressOf(rows);
  const firstOpen = rows.findIndex((step) => step.status !== "done");
  const currentId = rows.find((step) => step.status === "running")?.id ?? rows.find((step) => step.status === "failed")?.id;

  function marker(step: AgentCheckpoint) {
    const draws = changed.has(step.id) && (step.status === "done" || step.status === "failed");
    return (
      <span className={styles.marker}>
        <BlurCrossfade className={styles.flip} contentKey={step.status}>
          <AgentStatusIcon status={MARK_STATUS[step.status]} size={16} className={draws ? motion.strokeDraw : undefined} />
        </BlurCrossfade>
      </span>
    );
  }

  function end(step: AgentCheckpoint, faded: boolean) {
    const time = timeOf(step);
    const word = wordOf(step);
    const meta = time || word ? (
      <span className={styles.meta}>
        {time}
        {time && word ? " · " : null}
        {word ? <span className={styles.word}>{time ? word.toLowerCase() : word}</span> : null}
      </span>
    ) : null;
    const rewindable = !faded && onRewind && canRewind(step.status);
    if (!rewindable) return meta ? <span className={styles.end}>{meta}</span> : null;
    const open = confirmFor === step.id;
    const id = rewindId(step.id);
    return (
      <span className={styles.end} data-open={open || undefined}>
        {meta ? <span className={styles.endMeta}>{meta}</span> : null}
        <span className={styles.rewind}>
          <Button
            id={id}
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconStart="RotateCcw"
            aria-labelledby={`${id} ${baseId}-label-${idPart(step.id)}`}
            aria-expanded={open}
            aria-controls={open ? `${id}-confirm` : undefined}
            onClick={() => (open ? closeConfirm() : setConfirmFor(step.id))}
          >
            Rewind here
          </Button>
        </span>
      </span>
    );
  }

  function row(step: AgentCheckpoint, index: number, list: AgentCheckpoint[], faded: boolean, lastOnRail: boolean) {
    const lineDone = !faded && (firstOpen === -1 || index < firstOpen);
    const open = !faded && confirmFor === step.id;
    const labelId = faded ? undefined : `${baseId}-label-${idPart(step.id)}`;
    return (
      <li
        key={step.id}
        className={cx(styles.step, styles[step.status])}
        aria-current={!faded && step.id === currentId ? "step" : undefined}
        {...(faded ? {} : arrivalProps(arrived, step.id))}
      >
        <div className={styles.rail} aria-hidden="true">
          {marker(step)}
          {lastOnRail ? null : <span className={cx(styles.line, lineDone && styles.lineDone)} />}
        </div>
        <div className={cx(styles.body, index === list.length - 1 && lastOnRail && styles.bodyLast)}>
          <div className={styles.row}>
            <span id={labelId} className={styles.label}>
              {step.label}
            </span>
            <span className={styles.srOnly}>, {CHECKPOINT_WORD[step.status]}</span>
            {end(step, faded)}
          </div>
          {step.sublabel ? <p className={styles.sublabel}>{step.sublabel}</p> : null}
          {open ? (
            <div id={`${rewindId(step.id)}-confirm`} className={styles.confirm} role="group" aria-labelledby={`${rewindId(step.id)}-text`} onKeyDown={confirmKeys}>
              <p id={`${rewindId(step.id)}-text`} className={styles.confirmText}>
                {CONFIRM_TEXT}
              </p>
              <div className={styles.confirmActions}>
                <Button size="sm" appearance="ghost" mode="neutral" onClick={closeConfirm}>
                  Cancel
                </Button>
                <Button ref={confirmRef} size="sm" appearance="outline" mode="neutral" onClick={() => confirmRewind(step.id)}>
                  Rewind
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </li>
    );
  }

  function branch() {
    if (!view.branchId || view.replaced.length === 0 || !view.replacedNumber) return null;
    const replacedName = `Attempt ${view.replacedNumber}`;
    const drawn = branchLive ? motion.strokeDraw : undefined;
    return (
      <li key={`${view.branchId}-branch`} className={cx(styles.step, styles.branch, branchLive && styles.branchLive)}>
        <div className={styles.rail} aria-hidden="true">
          <span className={cx(styles.line, styles.lineDone, styles.branchLine)} />
        </div>
        <div className={styles.body}>
          <p className={styles.branchLabel}>
            <GitBranch aria-hidden="true" size={12} strokeWidth={ICON_STROKE} className={cx(styles.branchIcon, drawn)} />
            <span>{replacedName} · left behind</span>
          </p>
          <ol className={styles.replaced} aria-label={`${replacedName}, replaced`}>
            {view.replaced.map((step, index, list) => row(step, index, list, true, index === list.length - 1))}
          </ol>
          <p className={cx(styles.branchLabel, styles.branchCurrent)}>
            <GitBranch aria-hidden="true" size={12} strokeWidth={ICON_STROKE} className={cx(styles.branchIcon, drawn)} />
            <span>
              Attempt {shown + 1}
              {latest ? " · current" : null}
            </span>
          </p>
        </div>
      </li>
    );
  }

  return (
    <section
      {...rest}
      {...nisthaAttr("agentcheckpoints", rest)}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
    >
      <header className={styles.header}>
        <div className={styles.titleRow}>
          {icon ? <LucideByName name={icon} size={16} className={styles.titleIcon} /> : null}
          <h3 id={titleId} className={styles.title}>
            {title}
          </h3>
          {tag ? <span className={styles.tag}>{tag}</span> : null}
        </div>
        {count > 1 ? (
          <KitLabelsProvider labels={ATTEMPT_LABELS}>
            <Pagination className={styles.pager} compact size="sm" pageCount={count} page={shown + 1} onPageChange={pickAttempt} />
          </KitLabelsProvider>
        ) : rows.length > 0 ? (
          <span className={styles.counter} aria-label={`Step ${counter.current} of ${counter.total}`}>
            {counter.current}/{counter.total}
          </span>
        ) : null}
      </header>
      {rows.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No checkpoints yet</p>
          <p className={styles.emptyBody}>The first one will appear when the run takes a step</p>
        </div>
      ) : (
        <ol
          ref={listRef}
          className={cx(styles.steps, switches > 0 && (switches % 2 ? styles.switchedOdd : styles.switchedEven))}
          aria-label={count > 1 ? `Attempt ${shown + 1}${latest ? ", current" : ""}` : undefined}
        >
          {rows.flatMap((step, index) => {
            const last = index === rows.length - 1;
            const item = row(step, index, rows, false, last);
            return step.id === view.branchId ? [item, branch()] : [item];
          })}
        </ol>
      )}
    </section>
  );
}
