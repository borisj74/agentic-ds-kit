"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleX, Lock, ShieldCheck } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Alert } from "../Alert";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card } from "../Card";
import { CardFooter } from "../Card/CardFooter";
import { Switch } from "../Switch";
import { Tooltip } from "../Tooltip";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import { useResolvedFocus } from "../shared/useResolvedFocus";
import { nisthaAttr } from "../shared/inspect";
import {
  DEFAULT_LOCKED,
  isMasked,
  maskedCount,
  maskText,
  maskedPayload,
  plural,
  segments,
  typeCounts,
  typeLabel,
} from "./redactionPreview.logic";
import type { RedactionPreviewProps } from "./RedactionPreview.types";
import styles from "./RedactionPreview.module.css";

export type { RedactionPreviewProps, RedactionSpan, RedactionRules, RedactionStatus, RedactionLayout } from "./RedactionPreview.types";

/**
 * Exactly what is about to leave the product for a model or outside tool, with sensitive values
 * masked by type and a rule per type, before it is sent.
 */
export function RedactionPreview({
  destination,
  region,
  payload,
  spans,
  rules = {},
  lockedTypes = DEFAULT_LOCKED,
  lockedReason = "Secrets stay masked, always",
  typeLabels,
  onRulesChange,
  onSend,
  onCancel,
  status = "pending",
  errorText,
  onRetry,
  layout = "inline",
  keepLast = {},
  className,
  ref,
  ...rest
}: RedactionPreviewProps) {
  const base = useId();
  // Keyed by the value (segment key), not its position, so a reveal stays on the same value when the data changes.
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const resolved = status === "sent" || status === "cancelled";
  const focus = useResolvedFocus(resolved);
  const masked = maskedCount(payload, spans, rules, lockedTypes);
  const counts = typeCounts(payload, spans);
  const total = counts.reduce((sum, c) => sum + c.count, 0);
  const unmasked = total - masked;
  const label = (type: string) => typeLabel(type, typeLabels);
  const [showBefore, setShowBefore] = useState(false);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const failed = status === "error";

  // Types whose mask flipped since mount. Only their placeholders crossfade, so first load stays static.
  const maskState: Record<string, boolean> = Object.fromEntries(counts.map(({ type }) => [type, isMasked(type, rules, lockedTypes)]));
  const [seen, setSeen] = useState<{ state: Record<string, boolean>; live: string[] }>(() => ({ state: maskState, live: [] }));
  const flippedNow = counts.map(({ type }) => type).filter((type) => type in seen.state && seen.state[type] !== maskState[type]);
  if (JSON.stringify(seen.state) !== JSON.stringify(maskState)) {
    setSeen({ state: maskState, live: [...new Set([...seen.live, ...flippedNow])] });
  }
  const swap = (type: string) => (seen.live.includes(type) ? styles.swap : undefined);

  // A send that fails moves focus to Try again (not when the card first renders failed).
  const wasFailed = useRef(failed);
  useEffect(() => {
    if (failed && !wasFailed.current) retryRef.current?.focus();
    wasFailed.current = failed;
  }, [failed]);

  if (resolved) {
    const sent = status === "sent";
    const Icon = sent ? ShieldCheck : CircleX;
    const text = sent
      ? `Sent to ${destination} with ${plural(masked, "value")} masked${unmasked > 0 ? `, ${unmasked} unmasked` : ""}`
      : `Not sent to ${destination}`;
    return (
      <section
        {...rest}
        {...nisthaAttr("redactionpreview", rest)}
        ref={mergeRefs(focus.rowRef, ref)}
        tabIndex={-1}
        className={cx(styles.resolved, styles[status], className)}
        aria-label={text}
      >
        <Icon size={16} strokeWidth={ICON_STROKE} className={styles.resolvedIcon} aria-hidden="true" />
        <span className={styles.resolvedLabel}>{sent ? "Sent" : "Cancelled"}</span>
        <span className={styles.resolvedText}>{text}</span>
      </section>
    );
  }

  function toggleReveal(key: string) {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function setRule(type: string, on: boolean) {
    onRulesChange?.({ ...rules, [type]: on });
  }

  const lockedHintId = `${base}-locked`;
  const send = () => onSend?.(maskedPayload(payload, spans, rules, lockedTypes, keepLast, typeLabels));
  // A rule's placeholder uses the first value of its type, so keepLast shows a real tail.
  const firstValue = (type: string) => segments(payload, spans).find((seg) => seg.kind === "span" && seg.span.type === type)?.text ?? "";
  const mask = (type: string, value: string) => maskText(type, value, keepLast, typeLabels, lockedTypes);

  const inlinePayload = segments(payload, spans).map((seg, i) => {
    if (seg.kind === "text") return <span key={i}>{seg.text}</span>;
    const name = label(seg.span.type);
    if (!isMasked(seg.span.type, rules, lockedTypes)) {
      return (
        <mark key={i} className={cx(styles.unmasked, swap(seg.span.type))}>
          <span className={styles.srOnly}>{`unmasked ${name.toLowerCase()}: `}</span>
          {seg.text}
        </mark>
      );
    }
    const shown = revealed.has(seg.key);
    return (
      <Tooltip key={seg.key} content={shown ? `${name}, shown to you only. It is still masked when sent.` : `${name}, masked. Select to show it to you only.`}>
        <button
          type="button"
          className={cx(styles.chip, shown && styles.chipShown, swap(seg.span.type))}
          aria-pressed={shown}
          aria-label={shown ? `masked ${name.toLowerCase()}, shown to you: ${seg.text}` : `masked ${name.toLowerCase()}`}
          onClick={() => toggleReveal(seg.key)}
        >
          {shown ? seg.text : mask(seg.span.type, seg.text)}
        </button>
      </Tooltip>
    );
  });

  // Before: the data as written, for the viewer only. Secrets stay masked here too.
  const beforePayload = segments(payload, spans).map((seg, i) => {
    if (seg.kind === "text") return <span key={i}>{seg.text}</span>;
    if (lockedTypes.includes(seg.span.type)) {
      return (
        <span key={i} className={styles.masked}>
          {`[${label(seg.span.type)}]`}
        </span>
      );
    }
    return <span key={i}>{seg.text}</span>;
  });

  // After: exactly what leaves.
  const afterPayload = segments(payload, spans).map((seg, i) => {
    if (seg.kind === "text") return <span key={i}>{seg.text}</span>;
    const name = label(seg.span.type);
    if (!isMasked(seg.span.type, rules, lockedTypes)) {
      return (
        <mark key={i} className={cx(styles.unmasked, swap(seg.span.type))}>
          <span className={styles.srOnly}>{`unmasked ${name.toLowerCase()}: `}</span>
          {seg.text}
        </mark>
      );
    }
    return (
      <span key={i} className={cx(styles.masked, swap(seg.span.type))}>
        <span className={styles.srOnly}>{`masked ${name.toLowerCase()}: `}</span>
        {mask(seg.span.type, seg.text)}
      </span>
    );
  });

  return (
    <Card
      {...rest}
      {...nisthaAttr("redactionpreview", rest)}
      ref={ref}
      size="sm"
      aria-label={`Sending to ${destination}`}
      className={cx(styles.root, className)}
      onFocusCapture={focus.onFocusCapture}
      onBlurCapture={focus.onBlurCapture}
    >
      <div className={styles.body}>
        {/* Title row as AgentSteering builds it: the title grows, the region Badge sits at the end. */}
        <header className={styles.header}>
          <h2 id={`${base}-title`} className={styles.title}>{`Sending to ${destination}`}</h2>
          {region ? (
            <Badge tone="neutral" appearance="soft" size="sm" className={styles.region}>
              {`${region} region`}
            </Badge>
          ) : null}
        </header>

        {counts.length > 0 ? (
          <div className={styles.rules} role="group" aria-labelledby={`${base}-rules`}>
            <div className={styles.rulesHead}>
              <p className={styles.rulesLegend} id={`${base}-rules`}>
                Found in this message
              </p>
              <span className={styles.rulesMeta}>{`${masked} of ${total} masked`}</span>
            </div>
            <ul className={styles.ruleList}>
              {counts.map(({ type, count }) => {
                const locked = lockedTypes.includes(type);
                const on = isMasked(type, rules, lockedTypes);
                const switchId = `${base}-rule-${type}`;
                const sentId = `${base}-sent-${type}`;
                const placeholder = on ? mask(type, firstValue(type)) : "";
                return (
                  <li key={type} className={styles.rule}>
                    <Switch
                      id={switchId}
                      size="sm"
                      ariaLabel={`${label(type)} (${count})`}
                      checked={on}
                      disabled={locked}
                      describedBy={locked ? `${sentId} ${lockedHintId}` : sentId}
                      onChange={(next) => setRule(type, next)}
                    />
                    <span className={styles.ruleText}>
                      <span className={styles.ruleName}>
                        <label htmlFor={switchId} className={styles.ruleLabel}>
                          {label(type)}
                        </label>
                        {locked ? <Lock size={16} strokeWidth={ICON_STROKE} className={styles.lockIcon} aria-hidden="true" /> : null}
                      </span>
                      {locked ? (
                        <span id={lockedHintId} className={styles.lockedReason}>
                          {lockedReason}
                        </span>
                      ) : null}
                      <span id={sentId} className={cx(styles.sentAs, !on && styles.sentWritten)}>
                        {on ? (
                          <span key={placeholder} className={swap(type)}>
                            <span className={styles.sentAsWord}>sent as </span>
                            {placeholder}
                          </span>
                        ) : (
                          <span key="written" className={swap(type)}>
                            sent as written
                          </span>
                        )}
                      </span>
                    </span>
                    <span className={styles.ruleCount} aria-hidden="true">
                      {count}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <span className={styles.none}>No sensitive values found</span>
        )}

        {failed ? (
          <Alert variant="danger" title="Couldn't send. Nothing left the product.">
            {errorText ?? "Your mask rules are kept. Try again when you're ready."}
          </Alert>
        ) : null}

        {layout === "split" ? (
          <div className={cx(styles.split, showBefore && styles.splitBefore)}>
            <section className={cx(styles.payloadWrap, styles.before)} aria-labelledby={`${base}-before`}>
              <p className={styles.payloadLabel} id={`${base}-before`}>
                Before · only you see this
              </p>
              <pre className={styles.payload} tabIndex={0} aria-labelledby={`${base}-before`}>
                {beforePayload}
              </pre>
            </section>
            <section className={cx(styles.payloadWrap, styles.after)} aria-labelledby={`${base}-after`}>
              <p className={styles.payloadLabel} id={`${base}-after`}>
                {`After · what ${destination} receives`}
              </p>
              <pre className={styles.payload} tabIndex={0} aria-labelledby={`${base}-after`}>
                {afterPayload}
              </pre>
            </section>
            <span className={styles.beforeToggle}>
              <Button size="sm" appearance="ghost" mode="neutral" iconStart={showBefore ? "EyeOff" : "Eye"} aria-expanded={showBefore} onClick={() => setShowBefore(!showBefore)}>
                {showBefore ? "Hide before" : "Show before"}
              </Button>
            </span>
          </div>
        ) : (
          <div className={styles.payloadWrap}>
            <p className={styles.payloadLabel} id={`${base}-payload`}>
              {`What ${destination} receives`}
            </p>
            <pre className={styles.payload} aria-labelledby={`${base}-payload`} tabIndex={0}>
              {inlinePayload}
            </pre>
          </div>
        )}

        {unmasked > 0 ? (
          <Alert variant="warning" title="Some values go out unmasked">
            {`${plural(unmasked, "value")} will reach ${destination} as written. Turn their rule back on to mask them.`}
          </Alert>
        ) : null}

        <CardFooter
          className={styles.footer}
          end={
            <>
              {onCancel ? (
                <Button appearance="outline" mode="neutral" onClick={onCancel}>
                  Cancel
                </Button>
              ) : null}
              {failed ? (
                <Button ref={retryRef} appearance="outline" mode="neutral" iconStart="RotateCcw" onClick={() => (onRetry ? onRetry() : send())}>
                  Try again
                </Button>
              ) : (
                <Button appearance="solid" mode="primary" onClick={send}>
                  Send
                </Button>
              )}
            </>
          }
        />
      </div>
    </Card>
  );
}
