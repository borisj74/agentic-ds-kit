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

export type { BadgeProps, BadgeTone, BadgeAppearance, BadgeSize } from "./Badge.types";

const ICON_SIZE = { sm: 12, md: 14, lg: 16 } as const;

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
  // Text badges crossfade when their words, icon or tone change (Running → Done); the box swaps at
  // once. At rest the markup is plain: kit BlurCrossfade wraps the content only from the first real
  // change on. It mounts holding the old content, then takes the new one before paint, so even the
  // first swap fades.
  const swapKey =
    typeof children === "string" || typeof children === "number" ? `${toneClass}|${icon ?? ""}|${children}` : null;
  const iconNode = icon ? <LucideByName name={icon} size={iconPx} className={styles.icon} /> : null;
  const content = (
    <>
      {iconNode}
      {children}
    </>
  );
  const [frozen, setFrozen] = useState<{ key: string; node: ReactNode } | null>(null);
  const [armed, setArmed] = useState(false);
  const shownRef = useRef<{ key: string | null; node: ReactNode }>({ key: swapKey, node: content });
  useLayoutEffect(() => {
    const before = shownRef.current;
    shownRef.current = { key: swapKey, node: content };
    if (armed || swapKey === null || before.key === null || before.key === swapKey) return;
    setArmed(true);
    setFrozen({ key: before.key, node: before.node });
    // content follows swapKey; only a key change matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swapKey]);
  // Hand BlurCrossfade the new content right after it mounts with the old (a microtask, before paint).
  useLayoutEffect(() => {
    if (!frozen) return;
    queueMicrotask(() => setFrozen(null));
  }, [frozen]);

  return (
    <span
      {...rest} {...nisthaAttr("badge", rest)}
      ref={ref}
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
