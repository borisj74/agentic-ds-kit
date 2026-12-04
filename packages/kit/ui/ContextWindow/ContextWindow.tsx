"use client";

import { useId, useState, type TransitionEvent } from "react";
import { CircleX, Layers, LoaderCircle, TriangleAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Collapsible } from "../Collapsible";
import { Meter } from "../Meter";
import { NumberTransition } from "../NumberTransition";
import { ShimmerText } from "../ShimmerText";
import { Skeleton } from "../Skeleton";
import { Tooltip } from "../Tooltip";
import { cx } from "../shared/cx";
import type { ContextWindowProps } from "./ContextWindow.types";
import styles from "./ContextWindow.module.css";
import motion from "../shared/motion.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { ContextWindowProps, ContextSegment, ContextCompaction } from "./ContextWindow.types";

const full = (value: number) => value.toLocaleString("en-US");
const short = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(value >= 100_000 ? 0 : 1)}K` : String(value);

const UNDO = "Undo";

type CompactionStatus = "compacting" | "compacted" | undefined;

interface CompactionTrack {
  /** The status this render was worked out for. Starts as the first status, so first load never animates. */
  status: CompactionStatus;
  /** The fill glides: during a compaction, and once more after Undo until that glide ends. */
  undoing: boolean;
  /** The compacted figures and summary row joined live, so they rise in. */
  joined: boolean;
  /** Live region text: only "Compacted, freed N tokens" and "Compaction undone". */
  announce: string;
}

/** How full the prompt context is and what uses the space. Built on kit Meter (compact) and NumberTransition. */
export function ContextWindow({
  used,
  limit,
  segments = [],
  warningAt = 0.8,
  compact = false,
  label = "Context window",
  onTrim,
  compaction,
  onUndo,
  loading = false,
  error,
  onRetry,
  className,
  ref,
  ...rest
}: ContextWindowProps) {
  const titleId = useId();
  const share = limit ? used / limit : 0;
  const state = !limit ? "unknown" : share >= 1 ? "full" : share >= warningAt ? "warn" : "ok";
  const percent = Math.min(100, Math.round(share * 100));
  const intent = state === "full" ? "danger" : state === "warn" ? "warning" : "info";

  const status = compaction?.status;
  const freed = compaction ? Math.max(0, compaction.before - used) : 0;
  const freedPercent = compaction ? Math.round((freed / Math.max(limit ?? compaction.before, 1)) * 100) : 0;
  const showUndo = status === "compacted" && Boolean(onUndo);

  // Worked out during render, so the glide class lands in the same commit as the new fill.
  const [track, setTrack] = useState<CompactionTrack>({ status, undoing: false, joined: false, announce: "" });
  if (track.status !== status) {
    setTrack({
      status,
      undoing: status === undefined,
      joined: status === "compacted",
      announce:
        status === "compacted"
          ? `Compacted, freed ${full(freed)} tokens`
          : status === undefined && track.status === "compacted"
            ? "Compaction undone"
            : track.announce,
    });
  }
  const glide = status !== undefined || track.undoing;
  const endGlide = (event: TransitionEvent<HTMLElement>) => {
    if (event.propertyName === "flex-grow" && track.undoing) setTrack({ ...track, undoing: false });
  };
  const liveRegion = (
    <span className={styles.srOnly} role="status">
      {track.announce}
    </span>
  );

  if (compact) {
    return (
      <section {...rest} {...nisthaAttr("contextwindow", rest)} ref={ref} className={cx(styles.compact, styles[state], className)} aria-label={label} aria-busy={loading || undefined}>
        {loading || status === "compacting" ? (
          <LoaderCircle size={14} strokeWidth={ICON_STROKE} className={styles.spin} aria-hidden="true" />
        ) : (
          <Layers size={14} strokeWidth={ICON_STROKE} className={styles.icon} aria-hidden="true" />
        )}
        <Meter
          className={styles.compactMeter}
          size="sm"
          value={loading || !limit ? "indeterminate" : percent}
          intent={intent}
          label={`${label}: ${loading ? "loading" : limit ? `${percent}% used` : "limit unknown"}`}
        />
        <span className={styles.compactValue}>{loading ? "– / –" : limit ? `${short(used)} / ${short(limit)}` : short(used)}</span>
        {status === "compacting" && !loading ? <span className={styles.srOnly}>Compacting</span> : null}
        {state === "warn" && !loading ? (
          <span className={styles.compactState}>
            <TriangleAlert size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span className={styles.srOnly}>Near limit</span>
          </span>
        ) : null}
        {state === "full" && !loading ? (
          <span className={styles.compactState}>
            <CircleX size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span className={styles.srOnly}>Full</span>
          </span>
        ) : null}
        {showUndo && !loading ? (
          <Tooltip content={UNDO}>
            <Button className={styles.compactUndo} appearance="ghost" mode="neutral" size="sm" iconStart="Undo2" ariaLabel={UNDO} onClick={onUndo} />
          </Tooltip>
        ) : null}
        {liveRegion}
      </section>
    );
  }

  const total = Math.max(limit ?? used, 1);

  return (
    <section {...rest} {...nisthaAttr("contextwindow", rest)} ref={ref} className={cx(styles.card, styles[state], glide && styles.glide, className)} aria-labelledby={titleId} aria-busy={loading || undefined}>
      <header className={styles.header}>
        <Layers size={16} strokeWidth={ICON_STROKE} className={styles.icon} aria-hidden="true" />
        <h3 id={titleId} className={styles.title}>
          {label}
        </h3>
        {state === "warn" && !loading && !error ? (
          <Badge tone="warning" size="sm">
            Near limit
          </Badge>
        ) : null}
        {state === "full" && !loading && !error ? (
          <Badge tone="danger" size="sm">
            Full
          </Badge>
        ) : null}
      </header>

      {loading ? (
        <div className={styles.loading}>
          <Skeleton width="40%" height="var(--space-6)" />
          <Skeleton width="100%" size="sm" />
          <div className={styles.loadingLines}>
            <Skeleton width="70%" size="sm" />
            <Skeleton width="60%" size="sm" />
            <Skeleton width="80%" size="sm" />
            <Skeleton width="65%" size="sm" />
            <Skeleton width="50%" size="sm" />
          </div>
        </div>
      ) : error ? (
        <p className={styles.error} role="alert">
          <CircleX size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className={styles.errorText}>{error}</span>
          {onRetry ? (
            <Button size="sm" appearance="outline" mode="neutral" className={styles.retry} onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </p>
      ) : (
        <>
          <p className={styles.figures}>
            <NumberTransition className={styles.used} value={used} format={(value) => full(Number(value))} label="Tokens used" />
            <span className={styles.of}>{limit ? `/ ${full(limit)} tokens` : "tokens used · limit unknown"}</span>
            {limit ? <span className={styles.percent}>{percent}% used</span> : null}
          </p>
          {limit ? (
            <div
              className={styles.bar}
              role="meter"
              aria-valuemin={0}
              aria-valuemax={limit}
              aria-valuenow={Math.min(used, limit)}
              aria-valuetext={`${full(used)} of ${full(limit)} tokens, ${percent}% used`}
              aria-label={label}
              onTransitionEnd={endGlide}
            >
              {segments.map((segment, index) => (
                <span
                  key={segment.id}
                  className={cx(styles.segment, styles[`seg${index % 5}`], index === segments.length - 1 && styles.segmentEnd)}
                  style={{ flexGrow: segment.tokens / total }}
                />
              ))}
              <span className={styles.rest} style={{ flexGrow: Math.max(0, (total - segments.reduce((sum, s) => sum + s.tokens, 0)) / total) }} />
            </div>
          ) : (
            <div className={styles.unknownBar} aria-hidden="true" />
          )}
          {segments.length && limit ? (
            <ul className={styles.legend}>
              {segments.map((segment, index) => (
                <li key={segment.id} className={styles.legendRow}>
                  <span className={cx(styles.dot, styles[`seg${index % 5}`])} aria-hidden="true" />
                  <span className={styles.legendLabel}>{segment.label}</span>
                  <span className={styles.legendValue}>{short(segment.tokens)}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {compaction && status === "compacted" ? (
            <div className={cx(styles.compaction, track.joined && motion.riseIn)}>
              <p className={styles.freed}>
                <span className={styles.freedValue}>
                  Freed {full(freed)} tokens · {freedPercent}%
                </span>
                <span className={styles.beforeValue}>was {full(compaction.before)}</span>
              </p>
              {compaction.summary ? (
                <Collapsible trigger="Earlier context summarized">
                  <p className={styles.summary}>{compaction.summary}</p>
                </Collapsible>
              ) : null}
            </div>
          ) : null}
          {status === "compacting" ? (
            <p className={styles.compacting}>
              <ShimmerText size="sm">Compacting context…</ShimmerText>
            </p>
          ) : null}
          {state === "warn" && status !== "compacting" ? (
            <p className={cx(styles.notice, styles.noticeWarn)}>
              <TriangleAlert size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Oldest messages will be trimmed soon. Trim now to keep control.
            </p>
          ) : null}
          {state === "full" && status !== "compacting" ? (
            <p className={cx(styles.notice, styles.noticeFull)}>
              <CircleX size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              No room left. The next turn drops the oldest messages automatically.
            </p>
          ) : null}
          {state === "unknown" ? (
            <p className={styles.unknownNote}>This model doesn&apos;t report its context size, so no percentage is shown.</p>
          ) : null}
          {(onTrim && limit) || showUndo ? (
            <CardFooter
              className={styles.footer}
              end={
                <>
                  {showUndo ? (
                    <Button size="sm" appearance="ghost" mode="neutral" iconStart="Undo2" onClick={onUndo}>
                      {UNDO}
                    </Button>
                  ) : null}
                  {onTrim && limit ? (
                    <Button
                      size="sm"
                      appearance="outline"
                      mode="neutral"
                      iconStart="Scissors"
                      disabled={status === "compacting" || undefined}
                      onClick={onTrim}
                    >
                      Trim oldest
                    </Button>
                  ) : null}
                </>
              }
            />
          ) : null}
        </>
      )}
      {liveRegion}
    </section>
  );
}
