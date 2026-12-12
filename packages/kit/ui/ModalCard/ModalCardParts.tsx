"use client";

import { createContext, useContext, useLayoutEffect, type ReactNode } from "react";
import { LucideByName } from "../Button/lucideName";
import { IconButton } from "../IconButton";
import { cx } from "../shared/cx";
import { useKitLabels } from "../shared/labels";
import type { ModalCardTone } from "./ModalCard.types";
import styles from "./ModalCard.module.css";

/*
 * The one overlay header and footer. ModalCard, AlertDialog (through ModalCard), Drawer and the
 * AppShell work panel (through ModalCard) render these, so every overlay reads the same. Internal:
 * not exported from the package.
 */

const TONE_ICON: Record<Exclude<ModalCardTone, "neutral">, string> = {
  info: "Info",
  success: "CircleCheck",
  warning: "TriangleAlert",
  danger: "CircleX",
};

/**
 * Internal: lets a rich (ReactNode) description name the dialog with its text only. The overlay provides the
 * description id; OverlayDescriptionText takes it and reports that it is there, so the overlay sets
 * aria-describedby only when it points at real text, never at controls beside it.
 */
export const OverlayDescriptionContext = createContext<{ id: string; onText: (present: boolean) => void } | null>(null);

/** Internal: the text part of a rich overlay description. It alone is the dialog's aria-describedby. */
export function OverlayDescriptionText({ children, className }: { children: ReactNode; className?: string }) {
  const context = useContext(OverlayDescriptionContext);
  useLayoutEffect(() => {
    if (!context) return undefined;
    context.onText(true);
    return () => context.onText(false);
  }, [context]);
  return (
    <span id={context?.id} className={className}>
      {children}
    </span>
  );
}

export interface OverlayHeaderProps {
  title: string;
  titleId: string;
  /** A string is a <p> carrying descriptionId. Anything else renders as is; see OverlayDescriptionText. */
  description?: ReactNode;
  descriptionId: string;
  eyebrow?: string;
  tone?: ModalCardTone;
  onClose?: () => void;
  /** Lucide icon before the eyebrow when the tone has none (the date pickers' CalendarDays). */
  icon?: string;
  /**
   * Replaces the visible title row's copy (Drawer header): the node sits beside Close and the h2 title
   * stays in the DOM, visually hidden, as the dialog's name.
   */
  heading?: ReactNode;
  className?: string;
}

/** Tone icon + eyebrow and Close on top, then the h2 title and the description (one sentence, or rich content). */
export function OverlayHeader({ title, titleId, description, descriptionId, eyebrow, tone = "neutral", onClose, icon, heading, className }: OverlayHeaderProps) {
  const labels = useKitLabels();
  const status = tone === "neutral" ? null : tone;
  const topIcon = status ? TONE_ICON[status] : icon;
  const hasTop = Boolean(eyebrow || status || icon);
  const close = onClose ? (
    <IconButton appearance="ghost" mode="neutral" size="sm" icon="X" ariaLabel={labels.close} onClick={onClose} />
  ) : null;

  return (
    <header className={cx(styles.header, className)}>
      {hasTop ? (
        <div className={styles.top}>
          <p className={styles.eyebrow} data-tone={status ?? undefined}>
            {topIcon ? <LucideByName name={topIcon} size={16} className={styles.toneIcon} /> : null}
            <span>{[status ? labels[status] : null, eyebrow].filter(Boolean).join(" · ")}</span>
          </p>
          {close}
        </div>
      ) : null}
      <div className={cx(styles.titleRow, heading ? styles.titleRowHeading : undefined)}>
        <div className={styles.copy}>
          <h2 id={titleId} className={heading ? styles.titleHidden : styles.title}>
            {title}
          </h2>
          {heading ? <div className={styles.heading}>{heading}</div> : null}
          {typeof description === "string" && description ? (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          ) : null}
        </div>
        {hasTop ? null : close}
      </div>
      {/* Rich content (a count and a Button) takes the full header width, so its controls line up with Close. */}
      {typeof description !== "string" && description ? <div className={styles.description}>{description}</div> : null}
    </header>
  );
}

/** footerStart (Ask or a count) on the left, the actions on the right. */
export function OverlayFooter({ footer, footerStart, className }: { footer?: ReactNode; footerStart?: ReactNode; className?: string }) {
  if (!footer && !footerStart) return null;
  return (
    <div className={cx(styles.footer, className)} data-part="footer">
      {footerStart ? (
        <div className={styles.footerStart} data-part="footer-start">
          {footerStart}
        </div>
      ) : null}
      {footer ? (
        <div className={styles.footerEnd} data-part="footer-end">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
