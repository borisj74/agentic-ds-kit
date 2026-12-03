"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, CircleCheck, CircleX, Layers, LoaderCircle } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { cx } from "../shared/cx";
import type { ToolCall, ToolCallCardProps, ToolCallStatus } from "./ToolCallCard.types";
import styles from "./ToolCallCard.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { ShimmerText } from "../ShimmerText";
import motion from "../shared/motion.module.css";
import { useExit } from "../shared/useExit";
import { useStatusChanges } from "../shared/useArrivals";
import { nisthaAttr } from "../shared/inspect";

export type { ToolCallCardProps, ToolCall, ToolCallStatus, ToolCallCardVariant } from "./ToolCallCard.types";

const STATUS_TEXT: Record<ToolCallStatus, string> = { running: "Running", done: "Done", error: "Failed" };

/** `draw`: the status just turned done or error live, so its check or cross draws in once. */
function StatusIcon({ status, draw }: { status: ToolCallStatus; draw?: boolean }) {
  if (status === "running") return <LoaderCircle size={16} strokeWidth={ICON_STROKE} className={cx(styles.icon, styles.spin)} aria-hidden="true" />;
  if (status === "error") return <CircleX size={16} strokeWidth={ICON_STROKE} className={cx(styles.icon, styles.iconError, draw && motion.strokeDraw)} aria-hidden="true" />;
  return <CircleCheck size={16} strokeWidth={ICON_STROKE} className={cx(styles.icon, styles.iconDone, draw && motion.strokeDraw)} aria-hidden="true" />;
}

function lines(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) return value as string[];
  if (typeof value === "string") return value.split("\n");
  return JSON.stringify(value, null, 2).split("\n");
}

/** Panel look: pretty JSON, but a list of plain values stays on one line ("charges": ["a", "b"]). */
function compactLines(value: unknown): string[] {
  if (value === undefined || value === null || typeof value === "string" || (Array.isArray(value) && value.every((item) => typeof item === "string"))) {
    return lines(value);
  }
  const flat = (item: unknown) => Array.isArray(item) && item.every((entry) => entry === null || typeof entry !== "object");
  const json = JSON.stringify(value, (_key, item) => (flat(item) ? `\u0000[${(item as unknown[]).map((entry) => JSON.stringify(entry)).join(", ")}]` : item), 2);
  return json.replace(/"\\u0000(.*)"(,?)$/gm, (_match, inner: string, comma: string) => `${JSON.parse(`"${inner}"`)}${comma}`).split("\n");
}

function PanelBox({ label, meta, body }: { label: string; meta?: string; body: string[] }) {
  return (
    <div className={styles.panelPane}>
      <div className={styles.panelLabel}>
        <span>{label}</span>
        {meta ? <span className={styles.paneMeta}>{meta}</span> : null}
      </div>
      <pre className={styles.panelCode} aria-label={label}>
        {body.join("\n")}
      </pre>
    </div>
  );
}

function useLiveDuration(running: boolean, startedAt: number | undefined, fallback: string | undefined) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!running || startedAt === undefined) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 100);
    const first = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, [running, startedAt]);
  if (!running || startedAt === undefined || now === null) return fallback;
  return `${(Math.max(0, now - startedAt) / 1000).toFixed(1)}s`;
}

function Pane({ label, meta, body, tone }: { label: string; meta?: string; body: string[]; tone?: "error" }) {
  return (
    <div className={cx(styles.pane, tone === "error" && styles.paneError)}>
      {tone === "error" ? null : (
        <div className={styles.paneHead}>
          <span>{label}</span>
          {meta ? <span className={styles.paneMeta}>{meta}</span> : null}
        </div>
      )}
      <pre className={styles.code} aria-label={label}>
        {body.join("\n")}
      </pre>
    </div>
  );
}

/**
 * One tool call on one line: status, name, summary and a live timer. Opens to arguments and result.
 * With `calls`, several calls roll into one group row.
 */
export function ToolCallCard({
  name = "",
  summary,
  status = "done",
  duration,
  startedAt,
  args,
  result,
  resultMeta,
  error,
  onRetry,
  attempt,
  calls,
  groupTitle,
  expanded,
  defaultExpanded,
  onExpandedChange,
  variant = "default",
  className,
  ref,
  ...rest
}: ToolCallCardProps) {
  const panel = variant === "panel" && !Array.isArray(calls);
  const panelId = useId();
  const argsId = useId();
  const [argsOpen, setArgsOpen] = useState(false);
  const group = Array.isArray(calls);
  const [innerOpen, setInnerOpen] = useState(defaultExpanded ?? (status === "error" && !group));
  const open = expanded ?? innerOpen;
  const live = useLiveDuration(status === "running" && !group, startedAt, duration);
  // The card's own status and each grouped call: a live change draws the new mark; a first load stays still.
  const changed = useStatusChanges([["\u0000card", status], ...(calls ?? []).map((call) => [call.id, call.status] as const)]);

  const argLines = panel ? compactLines(args) : lines(args);
  const resultLines = lines(result);
  const errorLines = lines(error);
  const hasDetail = group ? (calls?.length ?? 0) > 0 : argLines.length > 0 || resultLines.length > 0 || errorLines.length > 0 || Boolean(onRetry);

  // The panel stays for its exit (fold, fade and light blur) after it closes, then unmounts.
  const exit = useExit(hasDetail && open);

  function toggle() {
    const next = !open;
    if (expanded === undefined) setInnerOpen(next);
    onExpandedChange?.(next);
  }

  let headIcon;
  let headName: string;
  let headSummary: string | undefined;
  let headDuration: string | undefined;
  let headStatus: ToolCallStatus = status;

  if (group) {
    const list = calls ?? [];
    const done = list.filter((call) => call.status === "done").length;
    const running = list.filter((call) => call.status === "running").length;
    const failed = list.filter((call) => call.status === "error").length;
    headStatus = failed ? "error" : running ? "running" : "done";
    headIcon = <Layers size={16} strokeWidth={ICON_STROKE} className={cx(styles.icon, styles.iconGroup)} aria-hidden="true" />;
    headName = groupTitle ?? `Ran ${list.length} tool${list.length === 1 ? "" : "s"}`;
    headSummary = [done ? `${done} done` : "", running ? `${running} running` : "", failed ? `${failed} failed` : ""]
      .filter(Boolean)
      .join(" · ");
    headDuration = duration;
  } else {
    headIcon = <StatusIcon status={status} draw={changed.has("\u0000card")} />;
    headName = name;
    headSummary = summary;
    headDuration = live;
  }

  const Chevron = panel ? (open ? ChevronUp : ChevronDown) : open ? ChevronDown : ChevronRight;
  const headInner = (
    <>
      {headIcon}
      <span className={cx(styles.name, group && styles.groupName)}>{headName}</span>
      {panel ? (
        <span className={styles.summary}>
          {status === "running" || headSummary ? (
            <BlurCrossfade className={styles.summaryFade} contentKey={`${status}|${status === "running" ? "Running" : headSummary}`}>
              <span className={styles.summaryText}>
                {status === "running" ? <ShimmerText className={styles.liveWord}>Running</ShimmerText> : headSummary}
              </span>
            </BlurCrossfade>
          ) : null}
        </span>
      ) : headSummary ? (
        <span className={styles.summary}>{headSummary}</span>
      ) : (
        <span className={styles.summary} />
      )}
      {!panel && !group && status === "running" ? (
        <Badge tone="info" size="sm" className={styles.badge}>
          Running
        </Badge>
      ) : null}
      {!panel && !group && status === "error" ? (
        <Badge tone="danger" size="sm" className={styles.badge}>
          Failed
        </Badge>
      ) : null}
      {headDuration ? (
        <span className={styles.duration} aria-live={status === "running" ? "off" : undefined}>
          {headDuration}
        </span>
      ) : null}
      {hasDetail ? <Chevron size={16} strokeWidth={ICON_STROKE} className={styles.chevron} aria-hidden="true" /> : null}
      {panel && status === "running" ? null : <span className={styles.srOnly}>, {STATUS_TEXT[headStatus]}</span>}
    </>
  );

  return (
    <div {...rest} {...nisthaAttr("toolcallcard", rest)} ref={ref} className={cx(styles.card, styles[headStatus], panel && styles.panel, className)}>
      {hasDetail ? (
        <button type="button" className={styles.head} aria-expanded={open} aria-controls={panelId} onClick={toggle}>
          {headInner}
        </button>
      ) : (
        <div className={styles.head}>{headInner}</div>
      )}
      {hasDetail && exit.rendered ? (
        <div
          id={panelId}
          className={cx(motion.glideMount, exit.exiting && motion.glideClosing)}
          inert={exit.exiting || undefined}
        >
        <div className={motion.glideInner}>
        <div className={cx(styles.body, exit.exiting ? motion.exit : motion.fadeIn)}>
          {group ? (
            <ul className={styles.calls}>
              {(calls ?? []).map((call: ToolCall) => (
                <li key={call.id} className={cx(styles.call, styles[call.status])}>
                  <StatusIcon status={call.status} draw={changed.has(call.id)} />
                  <span className={styles.name}>{call.name}</span>
                  <span className={styles.summary}>{call.summary}</span>
                  {call.duration ? <span className={styles.duration}>{call.duration}</span> : null}
                  <span className={styles.srOnly}>, {STATUS_TEXT[call.status]}</span>
                </li>
              ))}
            </ul>
          ) : panel ? (
            <>
              {argLines.length && resultLines.length ? (
                <div className={styles.panelPair}>
                  <PanelBox label="Arguments" body={argLines} />
                  <PanelBox label="Result" meta={resultMeta} body={resultLines} />
                </div>
              ) : (
                <>
                  {argLines.length ? (
                    <div className={cx(errorLines.length > 0 && styles.panelWide)}>
                      <PanelBox label="Arguments" body={argLines} />
                    </div>
                  ) : null}
                  {resultLines.length ? <PanelBox label="Result" meta={resultMeta} body={resultLines} /> : null}
                </>
              )}
              {errorLines.length ? (
                <div className={styles.panelError} role="group" aria-label="Error">
                  {errorLines.map((line, index) => (
                    <p key={index} className={styles.panelErrorLine}>
                      {line}
                    </p>
                  ))}
                </div>
              ) : null}
              {errorLines.length && argLines.length && !resultLines.length ? (
                <div className={cx(styles.panelNarrow, styles.panelFold)}>
                  <button type="button" className={styles.panelFoldHead} aria-expanded={argsOpen} aria-controls={argsId} onClick={() => setArgsOpen((value) => !value)}>
                    <span>Arguments</span>
                    {argsOpen ? (
                      <ChevronUp size={16} strokeWidth={ICON_STROKE} className={styles.chevron} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={16} strokeWidth={ICON_STROKE} className={styles.chevron} aria-hidden="true" />
                    )}
                  </button>
                  <pre id={argsId} className={styles.panelFoldCode} aria-label="Arguments" hidden={!argsOpen}>
                    {argLines.join("\n")}
                  </pre>
                </div>
              ) : null}
              {onRetry ? (
                <div className={styles.panelFooter}>
                  <span className={styles.attempt}>{attempt ? `Attempt ${attempt.n} of ${attempt.max}` : null}</span>
                  <span className={styles.panelWide}>
                    <Button size="sm" appearance="outline" mode="neutral" iconStart="RotateCcw" onClick={onRetry}>
                      Retry
                    </Button>
                  </span>
                  <span className={styles.panelNarrow}>
                    <Button size="lg" appearance="outline" mode="neutral" iconStart="RotateCcw" block onClick={onRetry}>
                      Retry
                    </Button>
                  </span>
                </div>
              ) : null}
            </>
          ) : (
            <>
              {errorLines.length ? <Pane label="Error" body={errorLines} tone="error" /> : null}
              {argLines.length ? <Pane label="Arguments" body={argLines} /> : null}
              {resultLines.length ? <Pane label="Result" meta={resultMeta} body={resultLines} /> : null}
              {onRetry ? (
                <div className={styles.retry}>
                  <Button size="sm" appearance="outline" mode="neutral" iconStart="RotateCcw" onClick={onRetry}>
                    Retry
                  </Button>
                  {attempt ? (
                    <span className={styles.attempt}>
                      Attempt {attempt.n} of {attempt.max}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>
        </div>
        </div>
      ) : null}
    </div>
  );
}
