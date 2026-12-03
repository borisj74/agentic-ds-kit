"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, CircleStop, CodeXml, SquareStop } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import type { KitIcon } from "../Button/lucideName";
import { Card } from "../Card";
import { IconButton } from "../IconButton";
import { ShimmerText } from "../ShimmerText";
import { Tooltip } from "../Tooltip";
import { AgentStatusIcon } from "../shared/agentStatus";
import { useArrivals, useStatusChanges } from "../shared/useArrivals";
import { writeClipboard } from "../shared/clipboard";
import { cx } from "../shared/cx";
import { useKitLabels, type KitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import styles from "./TerminalStream.module.css";
import { atFoot, cssLength, elapsed, folds, outputText, visibleLines } from "./terminalStream.logic";
import type { TerminalCommand, TerminalCommandStatus, TerminalStreamProps } from "./TerminalStream.types";

export type { TerminalCommand, TerminalCommandStatus, TerminalStreamProps } from "./TerminalStream.types";

/** How long a copy button shows its check, matching CodeSnippet. */
const COPIED_MS = 1200;

function statusWord(labels: KitLabels, status: TerminalCommandStatus): string {
  if (status === "queued") return labels.queued;
  if (status === "running") return labels.running;
  if (status === "failed") return labels.runFailed;
  if (status === "stopped") return labels.stopped;
  return labels.runDone;
}

function toMs(value: string) {
  const text = value.trim();
  const number = parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : number * 1000;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/**
 * The first line index that is new since the previous change of `length`. Nothing is new on the first
 * render, and a shorter output (a replay) starts fresh, so only lines that stream in later rise in.
 */
function useFreshFrom(length: number): number {
  const [frame, setFrame] = useState({ length, from: length });
  if (frame.length !== length) {
    const next = { length, from: length > frame.length ? frame.length : length };
    setFrame(next);
    return next.from;
  }
  return frame.from;
}

/** A running command's live timer, in its own component so the tick never re-renders the output. */
function LiveTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 100);
    const first = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, [startedAt]);
  return <>{now === null ? "" : elapsed(now, startedAt)}</>;
}

function StatusMark({ status, draw }: { status: TerminalCommandStatus; draw: boolean }) {
  if (status === "stopped") {
    return <CircleStop aria-hidden="true" size={16} strokeWidth={ICON_STROKE} className={styles.stoppedIcon} />;
  }
  return <AgentStatusIcon status={status} size={16} className={draw ? motion.strokeDraw : undefined} />;
}

/** The bare Lucide Check is longer than the ringed marks' strokes, so its draw dash is set higher. */
const CHECK_DRAW = { "--stroke-draw-length": 24 } as CSSProperties;

/** Copy command shows a code mark, so it reads apart from Copy output (the plain copy mark) at a glance. */
const CODE_ICON = <CodeXml aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;
const STOP_ICON = <SquareStop aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;

function CopyButton({
  label,
  copiedLabel,
  text,
  describedBy,
  icon = "Copy",
}: {
  label: string;
  copiedLabel: string;
  text: string;
  describedBy: string;
  icon?: KitIcon;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await writeClipboard(text);
      setCopied(true);
    } catch {
      /* clipboard blocked: the button stays as it is */
    }
  }

  return (
    <>
      <Tooltip content={copied ? copiedLabel : label}>
        <IconButton
          size="sm"
          appearance="ghost"
          mode="neutral"
          icon={copied ? <Check aria-hidden="true" size={14} strokeWidth={ICON_STROKE} className={motion.strokeDraw} style={CHECK_DRAW} /> : icon}
          ariaLabel={label}
          aria-describedby={describedBy}
          onClick={copy}
        />
      </Tooltip>
      <span className={styles.srOnly} aria-live="polite">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}

interface CommandRowProps {
  command: TerminalCommand;
  prompt: string;
  foldAfter: number;
  maxHeight: string | undefined;
  onStop: ((id: string) => void) | undefined;
  draw: boolean;
  arrived: boolean;
  labels: KitLabels;
}

function CommandRow({ command, prompt, foldAfter, maxHeight, onStop, draw, arrived, labels }: CommandRowProps) {
  const id = useId().replace(/:/g, "");
  const commandId = `${id}-command`;
  const outputId = `${id}-output`;
  const { status } = command;
  const running = status === "running";
  const all = command.output ?? [];
  const hasOutput = all.length > 0;
  const foldable = folds(all.length, foldAfter);
  const [open, setOpen] = useState(false);
  const shown = visibleLines(all, open || !foldable);
  const freshFrom = useFreshFrom(all.length);

  const boxRef = useRef<HTMLPreElement>(null);
  /** Follows the newest line until the person scrolls up; scrolling back to the foot follows again. */
  const pinned = useRef(true);
  const fromHeight = useRef<number | null>(null);
  const [scrollable, setScrollable] = useState(false);

  /** Where the component last put the scroll. Anything above it since then is the person scrolling up. */
  const autoTop = useRef<number | null>(null);

  function follow(box: HTMLElement) {
    box.scrollTop = box.scrollHeight;
    autoTop.current = box.scrollTop;
    pinned.current = true;
  }

  function lineHeight(box: HTMLElement) {
    return parseFloat(getComputedStyle(box).lineHeight) || 0;
  }

  function onScroll() {
    const box = boxRef.current;
    if (box) pinned.current = atFoot(box, lineHeight(box));
  }

  // A wheel turn up lets go at once, before its scroll event (which can land a frame after a new line).
  // A turn down that reaches the foot follows again, even when lines land while the wheel glide is
  // still going and leave it a few lines short.
  function onWheel(event: { deltaY: number; deltaMode: number }) {
    const box = boxRef.current;
    if (!box) return;
    if (event.deltaY < 0) {
      pinned.current = false;
      return;
    }
    const step = event.deltaMode === 1 ? event.deltaY * lineHeight(box) : event.deltaMode === 2 ? event.deltaY * box.clientHeight : event.deltaY;
    if (box.scrollHeight - box.clientHeight - box.scrollTop <= step + lineHeight(box)) {
      // The wheel glide is still above the last auto position, so that check starts over from here.
      pinned.current = true;
      autoTop.current = null;
    }
  }

  // The output box lands at its foot whenever it appears, so a folded log shows its newest lines (where
  // errors are), and follows again from there.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (box) follow(box);
  }, [hasOutput]);

  // New output while running: stay at the foot if the person was there. A scroll up that has not fired
  // its event yet still counts. Output that starts over (a rerun of the same command) follows again.
  const lastLength = useRef(all.length);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const restarted = all.length < lastLength.current;
    lastLength.current = all.length;
    if (!box) return;
    if (restarted) pinned.current = true;
    else if (autoTop.current !== null && box.scrollTop < autoTop.current - 1) pinned.current = false;
    if (running && pinned.current) follow(box);
  }, [all.length, running]);

  // Fold and unfold: the box glides from its old height to its new one on the enter or exit timing,
  // so the rows below move with it instead of jumping. Reduced motion: it changes at once.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const from = fromHeight.current;
    fromHeight.current = null;
    if (!box || from === null) return;
    if (!open || pinned.current) follow(box);
    if (prefersReducedMotion() || typeof box.animate !== "function") return;
    const to = box.getBoundingClientRect().height;
    if (Math.abs(to - from) < 1) return;
    const tokens = getComputedStyle(box);
    const phase = open ? "enter" : "exit";
    const duration = toMs(tokens.getPropertyValue(`--motion-${phase}-duration`));
    if (!duration) return;
    const easing = tokens.getPropertyValue(`--motion-${phase}-easing`).trim() || "ease-out";
    const animation = box.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing });
    return () => animation.cancel();
  }, [open]);

  // The output region takes focus only when it scrolls, so keyboard users can scroll it.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const update = () => setScrollable(box.scrollHeight > box.clientHeight + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, [hasOutput]);

  function toggle() {
    fromHeight.current = boxRef.current?.getBoundingClientRect().height ?? null;
    setOpen((value) => !value);
  }

  const time = running && command.startedAt !== undefined ? <LiveTimer startedAt={command.startedAt} /> : command.duration;
  const failedExit = status === "failed" && command.exitCode !== undefined ? labels.exitCode(command.exitCode) : null;

  const boxStyle = {
    "--terminal-fold-lines": foldAfter,
    ...(open && maxHeight ? { maxHeight } : {}),
  } as CSSProperties;

  return (
    <li className={cx(styles.row, arrived && motion.riseIn)} data-status={status}>
      <div className={styles.head}>
        <BlurCrossfade contentKey={status} className={styles.mark}>
          <StatusMark status={status} draw={draw} />
        </BlurCrossfade>
        <code className={styles.command} id={commandId} title={command.command}>
          {command.cwd ? <span className={styles.cwd}>{command.cwd} </span> : null}
          <span className={styles.prompt} aria-hidden="true">
            {prompt}{" "}
          </span>
          {command.command}
        </code>
        <span className={cx(styles.meta, status === "failed" && styles.metaFailed)}>
          {running ? (
            <ShimmerText size="sm" className={styles.word}>
              {labels.running}
            </ShimmerText>
          ) : (
            <span className={styles.word}>{statusWord(labels, status)}</span>
          )}
          {time ? <span className={styles.time}>{time}</span> : null}
          {failedExit ? <span className={styles.exit}>{failedExit}</span> : null}
        </span>
        <span className={styles.actions}>
          {running && onStop ? (
            <Tooltip content={labels.chatStop}>
              <IconButton
                size="sm"
                appearance="ghost"
                mode="neutral"
                icon={STOP_ICON}
                ariaLabel={labels.chatStop}
                aria-describedby={commandId}
                onClick={() => onStop(command.id)}
              />
            </Tooltip>
          ) : null}
          <CopyButton label={labels.copyCommand} copiedLabel={labels.copied} text={command.command} describedBy={commandId} icon={CODE_ICON} />
          {all.length > 0 ? (
            <CopyButton label={labels.copyOutput} copiedLabel={labels.copied} text={outputText(command)} describedBy={commandId} />
          ) : null}
        </span>
      </div>
      {all.length > 0 ? (
        <div className={styles.body}>
          <pre
            ref={boxRef}
            id={outputId}
            className={styles.output}
            data-folded={foldable && !open ? "" : undefined}
            style={boxStyle}
            role="region"
            aria-labelledby={commandId}
            tabIndex={scrollable ? 0 : undefined}
            onScroll={onScroll}
            onWheel={onWheel}
          >
            <code className={styles.code}>
              {shown.lines.map((line, index) => {
                const at = shown.start + index;
                return (
                  <span key={at} className={cx(styles.line, at >= freshFrom && motion.riseIn)}>
                    {line}
                  </span>
                );
              })}
            </code>
          </pre>
          {foldable ? (
            <Button
              size="sm"
              appearance="ghost"
              mode="neutral"
              iconEnd={open ? "ChevronUp" : "ChevronDown"}
              aria-expanded={open}
              aria-controls={outputId}
              className={styles.fold}
              onClick={toggle}
            >
              {open ? labels.showLess : labels.showAllLines(all.length)}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/**
 * Shell commands an agent runs, in a kit Card: one row per command with prompt, command, status
 * mark, duration and the exit code on failure. Output streams in below, folds after `foldAfter`
 * lines, follows the newest line while running until the person scrolls up, and can be stopped
 * (running only) or copied. Only status changes are announced, never each line.
 */
export function TerminalStream({
  commands,
  foldAfter = 12,
  maxHeight,
  onStop,
  prompt = "$",
  label,
  className,
  ref,
  ...rest
}: TerminalStreamProps) {
  const labels = useKitLabels();
  const heading = label ?? labels.terminal;

  const marks = useMemo(() => commands.map((command) => [command.id, command.status] as const), [commands]);
  const changed = useStatusChanges(marks);
  const ids = useMemo(() => commands.map((command) => command.id), [commands]);
  const arrived = useArrivals(ids);

  const announcement = commands
    .filter((command) => changed.has(command.id))
    .map((command) => {
      const parts = [command.command, statusWord(labels, command.status)];
      if (command.status === "failed" && command.exitCode !== undefined) parts.push(labels.exitCode(command.exitCode));
      return parts.join(", ");
    })
    .join(". ");

  return (
    <Card {...rest} {...nisthaAttr("terminalstream", rest)} ref={ref} className={className} title={heading} flush>
      <ul className={styles.list} aria-label={heading}>
        {commands.map((command) => (
          <CommandRow
            key={command.id}
            command={command}
            prompt={prompt}
            foldAfter={foldAfter}
            maxHeight={cssLength(maxHeight)}
            onStop={onStop}
            draw={changed.has(command.id) && (command.status === "done" || command.status === "failed")}
            arrived={arrived.has(command.id)}
            labels={labels}
          />
        ))}
      </ul>
      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>
    </Card>
  );
}
