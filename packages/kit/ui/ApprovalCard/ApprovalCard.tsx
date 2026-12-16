"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CirclePause, FilePen, ShieldCheck, SquareTerminal, Timer } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Progress } from "../Progress";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import { useResolvedFocus } from "../shared/useResolvedFocus";
import { KeyHint, ResolvedRow, reviewStyles } from "../shared/ResolvedRow";
import { handleReviewKeys } from "../shared/reviewKeys";
import type { ApprovalCardAction, ApprovalCardProps, ApprovalCardRisk } from "./ApprovalCard.types";
import styles from "./ApprovalCard.module.css";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import { useExit } from "../shared/useExit";

export type {
  ApprovalCardProps,
  ApprovalCardRisk,
  ApprovalCardStatus,
  ApprovalCardVariant,
  ApprovalCardAction,
  ApprovalCardCommand,
  ApprovalCardDiff,
  ApprovalCardDiffLine,
  ApprovalCardFact,
} from "./ApprovalCard.types";

const RISK_LABEL: Record<ApprovalCardRisk, string> = { low: "Low risk", medium: "Medium risk", high: "High risk" };
const RISK_TONE = { low: "success", medium: "warning", high: "danger" } as const;

function formatClock(totalSec: number): string {
  const sec = Math.max(0, Math.ceil(totalSec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** Elapsed time counts whole seconds up: 31.9 waited reads 0:31. */
function formatElapsed(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function summaryOf(action: ApprovalCardAction): string {
  return action.kind === "command" ? action.command : action.file;
}

function Preview({ action }: { action: ApprovalCardAction }) {
  if (action.kind === "command") {
    return (
      <figure className={styles.preview}>
        <figcaption className={styles.previewHead}>
          <SquareTerminal size={16} strokeWidth={ICON_STROKE} className={styles.previewIcon} aria-hidden="true" />
          <span className={styles.previewLabel}>Exact command</span>
          {action.target ? <span className={styles.previewTarget}>{action.target}</span> : null}
        </figcaption>
        <pre className={styles.code}>
          <span className={styles.line}>
            <span className={styles.gutter} aria-hidden="true">
              $
            </span>
            <code className={styles.text}>{action.command}</code>
          </span>
          {action.note ? (
            <span className={cx(styles.line, styles.comment)}>
              <span className={styles.gutter} aria-hidden="true" />
              <span className={styles.text}># {action.note}</span>
            </span>
          ) : null}
        </pre>
      </figure>
    );
  }
  return (
    <figure className={styles.preview}>
      <figcaption className={styles.previewHead}>
        <FilePen size={16} strokeWidth={ICON_STROKE} className={styles.previewIcon} aria-hidden="true" />
        <span className={cx(styles.previewLabel, styles.mono)}>{action.file}</span>
      </figcaption>
      <pre className={styles.code}>
        {action.lines.map((line, index) => (
          <span key={index} className={cx(styles.line, styles[line.type])}>
            <span className={styles.gutter} aria-hidden="true">
              {line.type === "add" ? "+" : line.type === "remove" ? "−" : ""}
            </span>
            <span className={styles.srOnly}>{line.type === "add" ? "Added: " : line.type === "remove" ? "Removed: " : ""}</span>
            <code className={styles.text}>{line.text}</code>
          </span>
        ))}
      </pre>
    </figure>
  );
}

/**
 * The agent asks before it acts: risk, what will happen in words (facts), the exact command or
 * diff, and Approve (⌘/Ctrl+Enter) / Deny (Escape). Resolved cards collapse to one line.
 */
export function ApprovalCard({
  eyebrow,
  title,
  description,
  risk = "medium",
  action,
  facts,
  status = "pending",
  variant = "default",
  waitingSec,
  countdownSec,
  onApprove,
  onDeny,
  onExpire,
  resolvedBy,
  resolvedAt,
  approveLabel = "Approve",
  denyLabel = "Deny",
  approveAppearance = "solid",
  className,
  ref,
  ...rest
}: ApprovalCardProps) {
  const titleId = useId();
  const descriptionId = useId();
  const pending = status === "pending";
  // A card resolved while on screen first exits (fade, light blur, small drop on the exit timing),
  // then the resolved row rises in where it was. Focus moves to the row once it is there.
  const exit = useExit(pending);
  const focus = useResolvedFocus(!exit.rendered);
  const [remaining, setRemaining] = useState(countdownSec);
  const [countdownFrom, setCountdownFrom] = useState(countdownSec);
  const expireRef = useRef(onExpire ?? onDeny);
  const [wasPending, setWasPending] = useState(pending);
  const [resolvedLive, setResolvedLive] = useState(false);
  if (wasPending !== pending) {
    setWasPending(pending);
    setResolvedLive(wasPending && !pending);
  }
  // The callout is a box inside a board card: no visible clock, so no silent auto-deny either.
  const counting = pending && variant !== "callout" && countdownSec !== undefined && countdownSec > 0;
  const [waited, setWaited] = useState(waitingSec);
  const [waitedFrom, setWaitedFrom] = useState(waitingSec);
  const waiting = pending && variant === "compact" && waitingSec !== undefined;

  // A new countdownSec restarts the timer (state reset during render, not in an effect).
  if (countdownFrom !== countdownSec) {
    setCountdownFrom(countdownSec);
    setRemaining(countdownSec);
  }

  // A new waitingSec restarts the count from that value (state reset during render, not in an effect).
  if (waitedFrom !== waitingSec) {
    setWaitedFrom(waitingSec);
    setWaited(waitingSec);
  }

  useEffect(() => {
    expireRef.current = onExpire ?? onDeny;
  });

  useEffect(() => {
    if (!waiting) return;
    const id = window.setInterval(() => setWaited((value) => (value ?? 0) + 1), 1000);
    return () => window.clearInterval(id);
  }, [waiting]);

  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => {
      setRemaining((value) => {
        const next = (value ?? 0) - 1;
        if (next <= 0) {
          window.clearInterval(id);
          expireRef.current?.();
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  if (!exit.rendered) {
    const label = status === "approved" ? "Approved" : status === "denied" ? "Denied" : "Expired";
    const meta =
      status === "expired" ? "auto-denied" : [resolvedBy, resolvedAt].filter(Boolean).join(" · ") || undefined;
    return (
      <ResolvedRow
        {...rest} {...nisthaAttr("approvalcard", rest)}
        as="article"
        ref={mergeRefs(focus.rowRef, ref)}
        className={cx(resolvedLive && motion.riseIn, className)}
        outcome={status === "approved" ? "yes" : status === "denied" ? "no" : "expired"}
        label={label}
        text={<span className={styles.mono}>{summaryOf(action)}</span>}
        meta={meta}
        aria-label={`${label}: ${title}`}
      />
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    handleReviewKeys(event, { onYes: onApprove, onNo: onDeny });
  }

  const fraction = counting && remaining !== undefined ? (remaining / countdownSec) * 100 : 0;

  const lastSeconds = counting && remaining !== undefined && remaining <= 10;
  const compact = variant === "compact";
  const callout = variant === "callout";
  const small = compact || callout;

  // One Approve for every variant: the view's one solid primary, or outline neutral when the page
  // already has its solid primary (approveAppearance outline). Compact and callout use sm with the
  // shortcut; compact drops the icon.
  const outlineApprove = approveAppearance === "outline";
  const approveButton = (
    <Button
      size={small ? "sm" : undefined}
      appearance={outlineApprove ? "outline" : "solid"}
      mode={outlineApprove ? "neutral" : "primary"}
      iconStart={compact ? undefined : "Check"}
      shortcut={small ? "⌘⏎" : undefined}
      aria-keyshortcuts="Meta+Enter Control+Enter"
      onClick={onApprove}
    >
      {approveLabel}
    </Button>
  );

  const denySmall = (
    <Button size="sm" appearance="outline" mode="neutral" shortcut="Esc" aria-keyshortcuts="Escape" onClick={onDeny}>
      {denyLabel}
    </Button>
  );

  if (callout) {
    // Inside a WorkBoard waiting card: a caution box with the question, the exact command (no
    // prompt) and small Deny / Approve. The card's status line already says it waits on you, so the
    // risk is read out with the title, not shown. Keys stay scoped to the box's focus.
    return (
      <article
        {...rest} {...nisthaAttr("approvalcard", rest)}
        ref={ref}
        tabIndex={-1}
        className={cx(styles.callout, reviewStyles.focusRing, exit.exiting && styles.exiting, className)}
        onFocusCapture={focus.onFocusCapture}
        onBlurCapture={focus.onBlurCapture}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onKeyDown={handleKeyDown}
      >
        <h4 id={titleId} className={styles.calloutTitle}>
          {title}
          <span className={styles.srOnly}>, {RISK_LABEL[risk]}</span>
        </h4>
        {description ? (
          <p id={descriptionId} className={styles.calloutDescription}>
            {description}
          </p>
        ) : null}
        {action.kind === "command" ? (
          <pre className={styles.calloutCode}>
            <code>{action.command}</code>
          </pre>
        ) : (
          <Preview action={action} />
        )}
        <footer className={styles.compactActions}>
          {denySmall}
          {approveButton}
        </footer>
      </article>
    );
  }

  if (compact) {
    // Inside AgentMonitor: the run already says it is waiting, so the card is one row, one line of
    // copy, the exact action and small buttons. The risk is read out with the title, not shown.
    return (
      <article
        {...rest} {...nisthaAttr("approvalcard", rest)}
        ref={ref}
        tabIndex={-1}
        className={cx(styles.card, styles.compact, reviewStyles.focusRing, className)}
        onFocusCapture={focus.onFocusCapture}
        onBlurCapture={focus.onBlurCapture}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onKeyDown={handleKeyDown}
      >
        <header className={styles.compactHead}>
          <CirclePause size={16} strokeWidth={ICON_STROKE} className={styles.compactIcon} aria-hidden="true" />
          <h3 id={titleId} className={styles.compactTitle}>
            {title}
            <span className={styles.srOnly}>, {RISK_LABEL[risk]}</span>
          </h3>
          {waiting && waited !== undefined ? (
            <span className={styles.compactTimer}>
              waiting{" "}
              <span role="timer" aria-live="off">
                {formatElapsed(waited)}
              </span>
            </span>
          ) : null}
          {counting && remaining !== undefined ? (
            <span className={styles.compactTimer}>
              {/* With the waiting timer beside it, the words show so the two clocks read apart. */}
              <span className={waiting && waited !== undefined ? undefined : styles.srOnly}>Auto-deny in </span>
              <span role="timer" aria-live="off">
                {formatClock(remaining)}
              </span>
            </span>
          ) : null}
        </header>
        {description ? (
          // One line with an ellipsis; the title shows the whole description on hover.
          <p id={descriptionId} className={styles.compactDescription} title={description}>
            {description}
          </p>
        ) : null}
        <Preview action={action} />
        <span className={styles.srOnly} role="status">
          {lastSeconds ? "Denies in 10 seconds" : ""}
        </span>
        <footer className={styles.compactActions}>
          {denySmall}
          {approveButton}
        </footer>
      </article>
    );
  }

  return (
    <article
      {...rest} {...nisthaAttr("approvalcard", rest)}
      ref={ref}
      tabIndex={-1}
      className={cx(styles.card, reviewStyles.focusRing, exit.exiting && styles.exiting, className)}
      onFocusCapture={focus.onFocusCapture}
      onBlurCapture={focus.onBlurCapture}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onKeyDown={handleKeyDown}
    >
      <header className={styles.heading}>
        {eyebrow ? <div className={styles.eyebrow}>{eyebrow}</div> : null}
        <div className={styles.titleRow}>
          <ShieldCheck size={16} strokeWidth={ICON_STROKE} className={styles.titleIcon} aria-hidden="true" />
          <h3 id={titleId} className={styles.title}>
            {title}
          </h3>
          <Badge tone={RISK_TONE[risk]} size="sm" className={styles.risk}>
            {RISK_LABEL[risk]}
          </Badge>
        </div>
        {description ? (
          <p id={descriptionId} className={styles.description}>
            {description}
          </p>
        ) : null}
      </header>

      {counting && remaining !== undefined ? (
        <p className={styles.countdownText}>
          <Timer size={16} strokeWidth={ICON_STROKE} className={styles.countdownIcon} aria-hidden="true" />
          <span>Auto-deny in</span>
          <span className={styles.clock} role="timer" aria-live="off">
            {formatClock(remaining)}
          </span>
        </p>
      ) : null}

      {facts && facts.length > 0 ? (
        <dl className={styles.facts}>
          {facts.map((fact) => (
            <div key={fact.label} className={styles.fact}>
              <dt className={styles.factLabel}>{fact.label}</dt>
              <dd className={styles.factValue}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <Preview action={action} />

      {counting ? <Progress size="sm" tone="warning" value={fraction} ariaLabel="Time left before auto-deny" /> : null}
      <span className={styles.srOnly} role="status">
        {lastSeconds ? "Denies in 10 seconds" : ""}
      </span>

      <CardFooter
        className={styles.footer}
        start={<KeyHint className={styles.keyHint}>⌘⏎ approve · Esc deny</KeyHint>}
        end={
          <>
            <Button appearance="outline" mode="neutral" aria-keyshortcuts="Escape" onClick={onDeny}>
              {denyLabel}
            </Button>
            {approveButton}
          </>
        }
      />
    </article>
  );
}
