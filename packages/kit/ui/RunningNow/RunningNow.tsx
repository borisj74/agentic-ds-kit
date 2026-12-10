"use client";

import { useId } from "react";
import { CirclePause, CircleX, LoaderCircle } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Skeleton } from "../Skeleton";
import { Tooltip } from "../Tooltip";
import { cx } from "../shared/cx";
import type { RunningNowItem, RunningNowProps, RunningNowStatus } from "./RunningNow.types";
import { Empty } from "../Empty";
import styles from "./RunningNow.module.css";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import { arrivalProps, useArrivals, useStatusChanges } from "../shared/useArrivals";

export type { RunningNowProps, RunningNowItem, RunningNowStatus, RunningNowLayout } from "./RunningNow.types";

type Exception = Exclude<RunningNowStatus, "running">;

const EXCEPTION_ICON = { waiting: CirclePause, failed: CircleX } as const;
const EXCEPTION_TEXT: Record<Exception, string> = { waiting: "Needs you", failed: "Failed" };
const EXCEPTION_TONE = { waiting: "warning", failed: "danger" } as const;
/** Exceptions first: waiting, then failed, then running. Array sort is stable, so the caller's order holds inside each group. */
const ORDER: Record<RunningNowStatus, number> = { waiting: 0, failed: 1, running: 2 };

/** Arrival key by tier: a run that moves from the quiet line to a chip counts as arriving there. */
const tierKey = (item: RunningNowItem) => `${item.status === "running" ? "q" : "x"}:${item.id}`;

/** A waiting or failed run: a chip of its own with the status word in a kit Badge. */
function ExceptionItem({
  item,
  onSelect,
  onStop,
  draw,
  arrived,
}: {
  item: RunningNowItem & { status: Exception };
  onSelect?: (id: string) => void;
  onStop?: (id: string) => void;
  /** The run just turned failed live: its cross draws in once. */
  draw?: boolean;
  arrived: ReadonlyMap<string, number>;
}) {
  const Icon = EXCEPTION_ICON[item.status];
  const body = (
    <>
      <Icon size={16} strokeWidth={ICON_STROKE} className={cx(styles.icon, draw && item.status === "failed" && motion.strokeDraw)} aria-hidden="true" />
      <span className={styles.name}>{item.name}</span>
      <span className={styles.srOnly}>, </span>
      <Badge size="sm" appearance="soft" tone={EXCEPTION_TONE[item.status]} className={styles.badge}>
        {EXCEPTION_TEXT[item.status]}
      </Badge>
      {item.activity ? (
        <>
          <span className={styles.srOnly}>, </span>
          <span className={styles.activity}>{item.activity}</span>
        </>
      ) : null}
      {item.elapsed ? <span className={styles.elapsed}>{item.elapsed}</span> : null}
    </>
  );
  const canStop = Boolean(onStop) && item.status !== "failed";
  return (
    <li className={styles.cell} {...arrivalProps(arrived, tierKey(item))}>
      <span className={cx(styles.item, styles.exception, styles[item.status], canStop && styles.withStop)}>
        {onSelect ? (
          <button type="button" className={cx(styles.main, styles.button)} onClick={() => onSelect(item.id)}>
            {body}
          </button>
        ) : (
          <span className={styles.main}>{body}</span>
        )}
        {canStop ? (
          <Button
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconStart="Square"
            className={styles.stop}
            ariaLabel={`Stop ${item.name}`}
            onClick={() => onStop?.(item.id)}
          />
        ) : null}
      </span>
    </li>
  );
}

/** A running agent in the quiet line: name and clock; what it does sits in a kit Tooltip and in screen-reader text. */
function QuietItem({
  item,
  onSelect,
  onStop,
  arrived,
}: {
  item: RunningNowItem;
  onSelect?: (id: string) => void;
  onStop?: (id: string) => void;
  arrived: ReadonlyMap<string, number>;
}) {
  const label = (
    <>
      <span className={styles.quietName}>{item.name}</span>
      {item.activity ? <span className={styles.srOnly}>, {item.activity}</span> : null}
      <span className={styles.srOnly}>, Running</span>
    </>
  );
  // With onSelect the name is a button, so the Tooltip opens on hover and on focus. Plain names stay
  // out of the tab order; the activity is still in their screen-reader text.
  const name = onSelect ? (
    <button type="button" className={cx(styles.quietButton, styles.button)} onClick={() => onSelect(item.id)}>
      {label}
    </button>
  ) : (
    <span className={styles.quietButton}>{label}</span>
  );
  return (
    <li className={styles.quietCell} {...arrivalProps(arrived, tierKey(item))}>
      {item.activity ? <Tooltip content={item.activity}>{name}</Tooltip> : name}
      {item.elapsed ? <span className={styles.elapsed}>{item.elapsed}</span> : null}
      {onStop ? (
        <IconButton size="sm" appearance="ghost" mode="neutral" icon="Square" className={styles.stop} ariaLabel={`Stop ${item.name}`} onClick={() => onStop(item.id)} />
      ) : null}
    </li>
  );
}

/** Many agents, small: a strip for a header (row) or a sidebar (stack). AgentMonitor shows one agent in detail. */
export function RunningNow({
  items,
  layout = "row",
  maxVisible,
  label = "Running now",
  onSelect,
  onShowAll,
  onStop,
  loading = false,
  emptyText = "Nothing running right now",
  idleText,
  className,
  ref,
  ...rest
}: RunningNowProps) {
  const labelId = useId();
  const limit = maxVisible ?? (layout === "row" ? 3 : 4);
  const sorted = [...items].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  // A run that turns failed live draws its cross in once; a first load stays still.
  const changed = useStatusChanges(items.map((item) => [item.id, item.status] as const));
  // Only rows that arrive after the first render move in (a run turning into a chip, a new run); the first load is still.
  const arrived = useArrivals(sorted.map(tierKey));
  const visible = sorted.slice(0, limit);
  const hidden = Math.max(0, items.length - visible.length);
  const exceptions = visible.filter((item): item is RunningNowItem & { status: Exception } => item.status !== "running");
  const running = visible.filter((item) => item.status === "running");
  // Idle: nothing runs and the person knows when it last did — no count, no icon, just the line.
  const idle = Boolean(idleText) && !loading && items.length === 0;
  // All fine in a row: nothing needs the person, so the label and the quiet line share one line.
  const calm = layout === "row" && !loading && exceptions.length === 0 && running.length > 0;

  return (
    <section
      {...rest} {...nisthaAttr("runningnow", rest)}
      ref={ref}
      className={cx(styles.strip, styles[`layout-${layout}`], className)}
      aria-labelledby={labelId}
      aria-busy={loading || undefined}
    >
      <div className={cx(styles.frame, calm && styles.calm)}>
        <h3 id={labelId} className={styles.label}>
          {label}
          {idle ? null : (
            <>
              <span className={styles.dot} aria-hidden="true">
                ·
              </span>
              <span className={styles.count} aria-hidden={loading || undefined}>
                {loading ? "…" : items.length}
              </span>
            </>
          )}
        </h3>
        {loading ? (
          <div className={styles.loading}>
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className={styles.skeletonLine}>
                <Skeleton shape="circle" width="var(--space-4)" />
                <div className={styles.skeletonText}>
                  <Skeleton width={["60%", "45%", "52%"][index]} size="sm" />
                </div>
              </div>
            ))}
          </div>
        ) : idle ? (
          <div className={styles.body}>
            <Empty size="sm" title={idleText ?? emptyText} />
          </div>
        ) : items.length === 0 ? (
          <div className={styles.body}>
            <Empty size="sm" icon="Clock" title={emptyText} />
          </div>
        ) : (
          <ul className={styles.list}>
            {exceptions.map((item) => (
              <ExceptionItem key={item.id} item={item} onSelect={onSelect} onStop={onStop} draw={changed.has(item.id)} arrived={arrived} />
            ))}
            {running.length > 0 || hidden > 0 ? (
              <li className={styles.quietRow}>
                {running.length > 0 ? <LoaderCircle size={16} strokeWidth={ICON_STROKE} className={styles.spinner} aria-hidden="true" /> : null}
                <ul className={cx(styles.quietList, onStop && styles.withStops)}>
                  {running.map((item) => (
                    <QuietItem key={item.id} item={item} onSelect={onSelect} onStop={onStop} arrived={arrived} />
                  ))}
                  {hidden > 0 ? (
                    <li className={cx(styles.quietCell, styles.more)}>
                      {hidden} more{onShowAll ? null : " running"}
                    </li>
                  ) : null}
                </ul>
              </li>
            ) : null}
          </ul>
        )}
        {onShowAll && !loading && items.length > 0 ? (
          <button type="button" className={styles.viewAll} onClick={onShowAll} aria-label={hidden > 0 ? `${hidden} more running, view all` : "View all running"}>
            View all
          </button>
        ) : null}
      </div>
    </section>
  );
}
