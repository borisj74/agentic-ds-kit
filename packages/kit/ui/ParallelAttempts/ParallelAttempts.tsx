"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { CardFooter } from "../Card/CardFooter";
import { ShimmerText } from "../ShimmerText";
import { AgentStatusIcon } from "../shared/agentStatus";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { useKitLabels } from "../shared/labels";
import { mergeRefs } from "../shared/mergeRefs";
import { useMediaQuery } from "../shared/useMediaQuery";
import { useStatusChanges } from "../shared/useArrivals";
import motion from "../shared/motion.module.css";
import {
  canDiscard,
  canPick,
  columnsFor,
  metaText,
  nextFirst,
  pickedAnnouncement,
  progressText,
  resolvePicked,
  settledAnnouncement,
} from "./parallelAttempts.logic";
import type { ParallelAttempt, ParallelAttemptsProps } from "./ParallelAttempts.types";
import styles from "./ParallelAttempts.module.css";

export type { ParallelAttempt, ParallelAttemptStatus, ParallelAttemptsProps } from "./ParallelAttempts.types";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

type TileRole = "open" | "winner" | "other";

interface LiveTrack {
  /** The status change set and pick this render was worked out for. They start as the first ones, so a first load is silent. */
  changed: ReadonlySet<string>;
  picked: string | null;
  /** The first attempt to finish while you watch. Never set on first load. */
  first: string | null;
  /** Live region text: only finished, failed and picked. */
  text: string;
  /** Bumped on each live pick: the winner settles and the others fold from where they stood. */
  settle: number;
}

/** Where focus goes after a pick or an undo, once the new layout has rendered. */
type FocusTarget = { action: "undo" } | { action: "use"; id: string };

/**
 * The same task run by several models or approaches side by side: watch them live, use one, and the
 * others fade and fold into one line you can open to pick again. Built on kit Button, Badge,
 * ShimmerText and the internal CardFooter, in Card sm's frame.
 */
export function ParallelAttempts({
  title,
  icon,
  attempts,
  picked,
  defaultPicked = null,
  onPick,
  onDiscard,
  className,
  ref,
  ...rest
}: ParallelAttemptsProps) {
  const labels = useKitLabels();
  const titleId = useId();
  const othersId = useId();
  const baseId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const rootRefs = useMemo(() => mergeRefs<HTMLElement>(rootRef, ref), [ref]);
  const reduced = useMediaQuery(REDUCED_MOTION);

  const controlled = picked !== undefined;
  const [innerPicked, setInnerPicked] = useState<string | null>(defaultPicked);
  const pickedId = resolvePicked(attempts, controlled ? picked : innerPicked);
  const words = { done: labels.runDone, failed: labels.runFailed, picked: labels.attemptPicked };

  const changed = useStatusChanges(attempts.map((attempt) => [attempt.id, attempt.status] as const));
  const [open, setOpen] = useState(false);
  const [settling, setSettling] = useState(false);

  // Worked out during render, so the announcement, the first mark and the fold land in one commit.
  const [live, setLive] = useState<LiveTrack>({ changed, picked: pickedId, first: null, text: "", settle: 0 });
  if (live.changed !== changed || live.picked !== pickedId) {
    let { text, first, settle } = live;
    if (live.changed !== changed) {
      text = settledAnnouncement(attempts, changed, words) || text;
      first = nextFirst(first, attempts, changed);
    }
    if (live.picked !== pickedId) {
      setOpen(false);
      if (pickedId) {
        text = pickedAnnouncement(attempts, pickedId, words);
        settle += 1;
        // The others start where they stood and fold on the next frame; reduced motion folds at once.
        setSettling(!reduced);
      } else {
        setSettling(false);
      }
    }
    setLive({ changed, picked: pickedId, first, text, settle });
  }

  useEffect(() => {
    if (!settling) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setSettling(false));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [settling, live.settle]);

  const focusNext = useRef<FocusTarget | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    const root = rootRef.current;
    if (!target || !root) return;
    focusNext.current = null;
    const buttons = [...root.querySelectorAll<HTMLElement>(`[data-action="${target.action}"]`)];
    const button = target.action === "undo" ? buttons[0] : buttons.find((node) => node.dataset.attempt === target.id);
    button?.focus();
  }, [pickedId]);

  const pick = (id: string | null) => {
    focusNext.current = id ? { action: "undo" } : pickedId ? { action: "use", id: pickedId } : null;
    if (!controlled) setInnerPicked(id);
    onPick(id);
  };

  const winner = pickedId ? attempts.find((attempt) => attempt.id === pickedId) : undefined;
  const others = winner ? attempts.filter((attempt) => attempt !== winner) : attempts;

  const tile = (attempt: ParallelAttempt, role: TileRole) => {
    // Ids from the attempt's place, so any id string stays a valid IDREF.
    const part = attempts.indexOf(attempt);
    const labelId = `${baseId}-label-${part}`;
    const useId = `${baseId}-use-${part}`;
    const discardId = `${baseId}-discard-${part}`;
    const percent = progressText(attempt);
    const meta = metaText(attempt);
    // The check draws once when an attempt finishes in front of you; never on first load or after a pick moves it.
    const draw = role === "open" && attempt.status === "done" && changed.has(attempt.id);
    const showUse = role !== "winner" && canPick(attempt);
    const showDiscard = role !== "winner" && Boolean(onDiscard) && canDiscard(attempt, pickedId);
    const isFirst = live.first === attempt.id;
    return (
      <li
        key={attempt.id}
        className={cx(styles.attempt, role === "winner" && styles.winner, role === "other" && styles.other)}
        aria-labelledby={labelId}
        data-attempt={attempt.id}
        data-status={attempt.status}
        data-role={role}
      >
        <div className={styles.head}>
          <div className={styles.name}>
            <h4 id={labelId} className={styles.label}>
              {attempt.label}
            </h4>
            {attempt.model ? <p className={styles.model}>{attempt.model}</p> : null}
          </div>
          {role === "winner" || isFirst ? (
            <span className={styles.marks}>
              {isFirst ? (
                <span className={cx(styles.mark, motion.fadeIn)} data-first="">
                  <Badge size="sm" appearance="outline" tone="neutral">
                    {labels.attemptFirst}
                  </Badge>
                </span>
              ) : null}
              {role === "winner" ? (
                <span className={styles.mark} data-picked="">
                  <Badge size="sm" tone="success" icon="Check">
                    {labels.attemptPicked}
                  </Badge>
                </span>
              ) : null}
            </span>
          ) : null}
        </div>

        <p className={styles.state} data-status={attempt.status}>
          <AgentStatusIcon status={attempt.status} className={cx(styles.stateIcon, draw && motion.strokeDraw)} />
          {attempt.status === "running" ? <ShimmerText size="sm">{labels.running}</ShimmerText> : null}
          {attempt.status === "done" ? <span>{labels.runDone}</span> : null}
          {attempt.status === "failed" ? <span>{labels.runFailed}</span> : null}
          {percent ? <span className={styles.progress}>{percent}</span> : null}
        </p>

        {attempt.summary ? <p className={styles.summary}>{attempt.summary}</p> : null}
        {meta ? <p className={styles.meta}>{meta}</p> : null}

        {showUse || showDiscard || role === "winner" ? (
          <CardFooter
            className={styles.footer}
            end={
              <>
                {showDiscard ? (
                  <Button size="sm" appearance="ghost" mode="neutral" id={discardId} aria-labelledby={`${discardId} ${labelId}`} onClick={() => onDiscard?.(attempt.id)}>
                    {labels.discard}
                  </Button>
                ) : null}
                {role === "winner" ? (
                  <Button size="sm" appearance="ghost" mode="neutral" iconStart="RotateCcw" data-action="undo" onClick={() => pick(null)}>
                    {labels.undo}
                  </Button>
                ) : null}
                {showUse ? (
                  <Button
                    size="sm"
                    appearance="outline"
                    mode="neutral"
                    data-action="use"
                    data-attempt={attempt.id}
                    id={useId}
                    aria-labelledby={`${useId} ${labelId}`}
                    onClick={() => pick(attempt.id)}
                  >
                    {labels.useThisOne}
                  </Button>
                ) : null}
              </>
            }
          />
        ) : null}
      </li>
    );
  };

  const columns = (count: number) => ({ "--attempt-columns": columnsFor(count) }) as CSSProperties;

  return (
    <section
      {...rest}
      {...nisthaAttr("parallelattempts", rest)}
      ref={rootRefs}
      className={cx(styles.card, className)}
      aria-labelledby={titleId}
    >
      <header className={styles.header}>
        {icon ? <LucideByName name={icon} size={16} className={styles.icon} /> : null}
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
      </header>

      {winner ? (
        <>
          <ul key={live.settle} className={cx(styles.list, live.settle > 0 && motion.fadeIn)} data-winner="">
            {tile(winner, "winner")}
          </ul>
          {others.length ? (
            <div className={styles.others}>
              <Button
                size="sm"
                appearance="ghost"
                mode="neutral"
                className={styles.toggle}
                iconEnd={open ? "ChevronUp" : "ChevronDown"}
                aria-expanded={open}
                aria-controls={othersId}
                onClick={() => setOpen((value) => !value)}
              >
                {open ? labels.showLess : labels.otherAttempts(others.length)}
              </Button>
              <div id={othersId} className={cx(motion.glide, (open || settling) && motion.glideOpen)} data-open={open ? "" : undefined}>
                <div className={motion.glideInner}>
                  <ul className={cx(styles.grid, !settling && styles.faded)} style={columns(others.length)}>
                    {others.map((attempt) => tile(attempt, "other"))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <ul className={styles.grid} style={columns(attempts.length)}>
          {attempts.map((attempt) => tile(attempt, "open"))}
        </ul>
      )}

      {/* One polite region: only finished, failed and picked, on live changes. Never progress or first load. */}
      <span className={styles.srOnly} role="status">
        {live.text}
      </span>
    </section>
  );
}
