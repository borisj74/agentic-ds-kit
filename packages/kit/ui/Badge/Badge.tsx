"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { LucideByName } from "../Button/lucideName";
import { BlurCrossfade } from "../BlurCrossfade";
import type { BadgeProps, BadgeTone } from "./Badge.types";
import { cx } from "../shared/cx";
import styles from "./Badge.module.css";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import { mergeRefs } from "../shared/mergeRefs";

export type { BadgeProps, BadgeTone, BadgeAppearance, BadgeSize } from "./Badge.types";

const ICON_SIZE = { sm: 12, md: 14, lg: 16 } as const;

function toMs(value: string) {
  const text = value.trim();
  const number = parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : number * 1000;
}

function resolvedTone(tone: BadgeTone): Exclude<BadgeTone, "brand"> {
  return tone === "brand" ? "primary" : tone;
}

export function Badge({
  children,
  tone = "neutral",
  appearance = "soft",
  size = "md",
  icon,
  removable = false,
  disabled = false,
  onRemove,
  className,
  ref,
  ...rest
}: BadgeProps) {
  const labels = useKitLabels();
  const iconPx = ICON_SIZE[size];
  const toneClass = resolvedTone(tone);
  // Text badges crossfade when their words, icon or tone change (Running → Done), and the badge's
  // width glides from the old label to the new one on the same timing, so text and box change
  // together. At rest the markup is plain: kit BlurCrossfade wraps the content only from the first
  // real change on. On that change it mounts holding the old content, then takes the new one before
  // paint, so even the first swap fades.
  const swapKey =
    typeof children === "string" || typeof children === "number" ? `${toneClass}|${icon ?? ""}|${children}` : null;
  const iconNode = icon ? <LucideByName name={icon} size={iconPx} className={styles.icon} /> : null;
  const content = (
    <>
      {iconNode}
      {children}
    </>
  );
  const [armed, setArmed] = useState(false);
  const [resting, setResting] = useState<{ key: string | null; node: ReactNode }>({ key: swapKey, node: content });
  const [frozen, setFrozen] = useState<{ key: string; node: ReactNode } | null>(null);
  if (!armed && swapKey !== resting.key) {
    if (swapKey !== null && resting.key !== null) {
      setArmed(true);
      setFrozen({ key: resting.key, node: resting.node });
    } else {
      setResting({ key: swapKey, node: content });
    }
  }
  // Hand BlurCrossfade the new content right after it mounts with the old (a microtask, before paint).
  useLayoutEffect(() => {
    if (!frozen) return;
    queueMicrotask(() => setFrozen(null));
  }, [frozen]);

  // Width glide: measure the label now on screen, and when it changes, animate the badge's width
  // from the old size (or from where a running glide has got to) to the new one.
  const shownKey = armed ? (frozen ? frozen.key : swapKey) : swapKey;
  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const widthRef = useRef<number | null>(null);
  const glideRef = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const el = badgeRef.current;
    if (!el) return;
    const glide = glideRef.current;
    const from = glide && glide.playState === "running" ? el.getBoundingClientRect().width : widthRef.current;
    glide?.cancel();
    glideRef.current = null;
    const to = el.getBoundingClientRect().width;
    widthRef.current = to;
    if (!armed || from == null || Math.abs(from - to) < 0.5 || typeof el.animate !== "function") return;
    const tokens = getComputedStyle(el);
    const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
    if (!duration) return;
    const easing = tokens.getPropertyValue("--motion-enter-easing").trim() || "ease-out";
    glideRef.current = el.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration, easing });
  }, [shownKey, armed]);

  return (
    <span
      {...rest} {...nisthaAttr("badge", rest)}
      ref={mergeRefs(badgeRef, ref)}
      className={cx(
        styles.badge,
        styles[appearance],
        styles[toneClass],
        styles[size],
        icon && styles.withIcon,
        disabled && styles.disabled,
        className,
      )}
      aria-disabled={disabled || undefined}
    >
      {armed && swapKey !== null ? (
        <BlurCrossfade contentKey={frozen ? frozen.key : swapKey} className={styles.crossfade}>
          {frozen ? frozen.node : content}
        </BlurCrossfade>
      ) : (
        content
      )}
      {removable ? (
        <button
          type="button"
          className={styles.remove}
          aria-label={labels.remove(String(children))}
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            onRemove?.();
          }}
        >
          <X size={iconPx} strokeWidth={ICON_STROKE} color="currentColor" aria-hidden />
        </button>
      ) : null}
    </span>
  );
}
