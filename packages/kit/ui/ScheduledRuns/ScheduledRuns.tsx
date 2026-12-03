"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleMinus } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { BlurCrossfade } from "../BlurCrossfade";
import { Card } from "../Card";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { AgentStatusIcon } from "../shared/agentStatus";
import { useStatusChanges } from "../shared/useArrivals";
import { useIsClient } from "../shared/useIsClient";
import { useKitLabels, type KitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import styles from "./ScheduledRuns.module.css";
import { markOf, relativeParts, showsNextRun, tickInterval, type ScheduledRunMark } from "./scheduledRuns.logic";
import type { ScheduledRun, ScheduledRunsProps } from "./ScheduledRuns.types";

export type {
  ScheduledRun,
  ScheduledRunLast,
  ScheduledRunResult,
  ScheduledRunState,
  ScheduledRunsProps,
} from "./ScheduledRuns.types";

const ACTION_RUN = "run";

/** The list's clock: the controlled `now`, else its own, ticking faster while a run is under two minutes away. */
function useClock(controlled: number | undefined, runs: readonly ScheduledRun[]): number {
  const [tick, setTick] = useState(() => controlled ?? Date.now());
  const interval = tickInterval(runs, controlled ?? tick);
  useEffect(() => {
    if (controlled !== undefined) return;
    const id = window.setInterval(() => setTick(Date.now()), interval);
    return () => window.clearInterval(id);
  }, [controlled, interval]);
  return controlled ?? tick;
}

function resultWord(labels: KitLabels, result: NonNullable<ScheduledRun["lastRun"]>["result"]): string {
  if (result === "failed") return labels.runFailed;
  if (result === "skipped") return labels.runSkipped;
  return labels.runDone;
}

function markWord(labels: KitLabels, mark: ScheduledRunMark): string | undefined {
  if (mark === "running") return labels.running;
  if (mark === "paused") return labels.paused;
  if (mark === "queued") return undefined;
  return resultWord(labels, mark);
}

/** The exact time behind a relative one, in the reader's own locale and time zone. Browser only. */
function exactTime(at: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(at);
}

/**
 * Recurring agent runs in a kit Card: title, count and New schedule in the header, one kit ListView
 * row per run with the schedule in plain words, the next run (exact time on hover or focus of the
 * row), the last result, a Run now icon Button and an on/off Switch. Times render only after mount,
 * so server and first client render match.
 */
export function ScheduledRuns({
  runs,
  now: nowProp,
  onPause,
  onResume,
  onRunNow,
  onCreate,
  label,
  size = "sm",
  empty,
  className,
  ref,
  ...rest
}: ScheduledRunsProps) {
  const labels = useKitLabels();
  const mounted = useIsClient();
  const clock = useClock(nowProp, runs);
  const now = mounted ? clock : null;
  const heading = label ?? labels.scheduledRuns;

  const marks = useMemo(() => runs.map((run) => [run.id, markOf(run)] as const), [runs]);
  const changed = useStatusChanges(marks);

  // Result and pause changes are said once, politely; the ticking countdown is never announced.
  const announcement = runs
    .filter((run) => changed.has(run.id))
    .map((run) => [run.name, markWord(labels, markOf(run))].filter(Boolean).join(", "))
    .join(". ");

  const items: ListViewItem[] = runs.map((run) => {
    const mark = markOf(run);
    const draw = changed.has(run.id) && (mark === "done" || mark === "failed");
    const icon =
      mark === "skipped" ? (
        <CircleMinus aria-hidden="true" size={16} strokeWidth={ICON_STROKE} className={styles.skipped} />
      ) : (
        <AgentStatusIcon status={mark} size={16} className={draw ? motion.strokeDraw : undefined} />
      );

    const last = run.lastRun;
    let lastText: string | undefined;
    if (last) {
      const word = resultWord(labels, last.result);
      const ago = now === null ? null : relativeParts(now - last.at);
      lastText = ago ? labels.lastRunAt(word, labels.relativeAgo(ago.amount, ago.unit)) : word;
    }

    const paused = run.state === "paused";
    const running = run.state === "running";
    const note = running ? labels.running : lastText;

    // A paused row says Paused where the next run was; a running row shows neither.
    let meta: string | undefined = paused ? labels.paused : undefined;
    let metaHint: string | undefined;
    if (now !== null && showsNextRun(run)) {
      const { amount, unit } = relativeParts(run.nextRunAt - now);
      meta = labels.nextRun(labels.relativeIn(amount, unit));
      metaHint = exactTime(run.nextRunAt);
    }

    const toggleable = Boolean(onPause || onResume);

    return {
      id: run.id,
      primary: run.name,
      secondary: run.schedule,
      icon: (
        <BlurCrossfade contentKey={mark} className={styles.mark}>
          {icon}
        </BlurCrossfade>
      ),
      note,
      noteTone: !running && last?.result === "failed" ? "danger" : undefined,
      live: running || undefined,
      meta,
      metaHint,
      muted: toggleable ? paused : undefined,
      actions: onRunNow
        ? [{ id: ACTION_RUN, label: labels.runNow, actionLabel: labels.runNowFor(run.name), icon: "Play", disabled: running }]
        : undefined,
      toggle: toggleable ? { checked: !paused, label: labels.scheduleOn(run.name) } : undefined,
    };
  });

  function onAction(id: string, actionId: string) {
    if (actionId === ACTION_RUN) onRunNow?.(id);
  }

  function onToggle(id: string, checked: boolean) {
    if (checked) onResume?.(id);
    else onPause?.(id);
  }

  return (
    <Card
      {...rest}
      {...nisthaAttr("scheduledruns", rest)}
      ref={ref}
      className={className}
      title={heading}
      badge={
        runs.length > 0 ? (
          <Badge tone="neutral" size="sm">
            {labels.scheduleCount(runs.length)}
          </Badge>
        ) : undefined
      }
      headerAction={onCreate ? { label: labels.newSchedule, iconStart: "Plus", appearance: "ghost", mode: "neutral", onClick: onCreate } : undefined}
      flush
    >
      <ListView
        label={heading}
        size={size}
        flush
        items={items}
        onAction={onAction}
        onToggle={onToggle}
        actionsReveal="hover"
        empty={empty}
      />
      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>
    </Card>
  );
}
