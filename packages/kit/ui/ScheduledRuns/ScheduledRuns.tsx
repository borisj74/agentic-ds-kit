"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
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
import { markOf, metaTexts, relativeParts, showsNextRun, tickInterval, type ScheduledRunMark } from "./scheduledRuns.logic";
import type { ScheduledRun, ScheduledRunsProps } from "./ScheduledRuns.types";

export type {
  ScheduledRun,
  ScheduledRunLast,
  ScheduledRunResult,
  ScheduledRunState,
  ScheduledRunsProps,
} from "./ScheduledRuns.types";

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

/**
 * The widest meta text in px, measured in the list's own meta font after mount (and again once web fonts
 * load). Undefined on the server and the first client render, so both match; the slot then takes this one
 * width in every row and keeps it through every state change.
 */
function useMetaWidth(list: RefObject<HTMLDivElement | null>, texts: readonly string[]): number | undefined {
  const [width, setWidth] = useState<number>();
  const key = texts.join("\u0000");
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const probe = document.createElement("span");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText =
        "position:absolute;visibility:hidden;white-space:nowrap;font-size:var(--type-size-caption);line-height:var(--type-line-body);font-variant-numeric:tabular-nums";
      root.appendChild(probe);
      let widest = 0;
      for (const text of key.split("\u0000")) {
        probe.textContent = text;
        widest = Math.max(widest, probe.getBoundingClientRect().width);
      }
      probe.remove();
      // No layout (a test DOM, a hidden list): leave the slot at its own width.
      if (widest > 0) setWidth(Math.ceil(widest) + 1);
    };
    measure();
    document.fonts?.ready.then(measure);
    return () => {
      cancelled = true;
    };
  }, [list, key]);
  return width;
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
 * row), the last result and an on/off Switch, the row's only control. Times render only after mount,
 * so server and first client render match.
 */
export function ScheduledRuns({
  runs,
  now: nowProp,
  onPause,
  onResume,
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
  const listRef = useRef<HTMLDivElement>(null);
  const metaWidth = useMetaWidth(listRef, metaTexts(labels));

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
    // The last result stays on the second line; the meta slot says Running…, Paused or the next run, and
    // crossfades in place when that changes (metaKey), never on a countdown tick.
    let meta: string | undefined;
    let metaKey = "next";
    let metaHint: string | undefined;
    if (running) {
      meta = labels.running;
      metaKey = "running";
    } else if (paused) {
      meta = labels.paused;
      metaKey = "paused";
    } else if (now !== null && showsNextRun(run)) {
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
      note: lastText,
      noteTone: last?.result === "failed" ? "danger" : undefined,
      live: running || undefined,
      meta,
      metaKey,
      metaHint,
      muted: toggleable ? paused : undefined,
      toggle: toggleable ? { checked: !paused, label: labels.scheduleOn(run.name) } : undefined,
    };
  });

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
        truncate="both"
        ref={listRef}
        className={styles.list}
        style={metaWidth === undefined ? undefined : ({ "--listview-meta-width": `${metaWidth}px` } as CSSProperties)}
        items={items}
        onToggle={onToggle}
        empty={empty}
      />
      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>
    </Card>
  );
}
