"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Badge, Button } from "agentic-ds-kit";
import styles from "../playground.module.css";

/**
 * One screen in a screens list: a live thumbnail (inert), its name with an optional tag beside it, one line, and a copy
 * button for the add command. The whole card opens the screen (href) or picks it (onSelect).
 */
export function ScreenCard({
  title,
  description,
  tag,
  tagTone = "neutral",
  thumb,
  href,
  onSelect,
  selected = false,
  copyText,
  headingLevel = 2,
}: {
  title: string;
  description?: string;
  /** A short category label shown as a kit Badge after the name, on its line, e.g. "Agents". */
  tag?: string;
  /** The tag's tone: neutral for a category, warning for a status such as Deprecated. */
  tagTone?: "neutral" | "warning";
  thumb: ReactNode;
  href?: string;
  onSelect?: () => void;
  selected?: boolean;
  copyText?: string;
  headingLevel?: 2 | 3;
}) {
  const [copied, setCopied] = useState(false);
  const Heading = headingLevel === 3 ? "h3" : "h2";

  async function copy() {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className={styles.screenCard} data-selected={selected || undefined}>
      <div className={styles.screenThumb} inert aria-hidden="true">
        {thumb}
      </div>
      <div className={styles.screenMeta}>
        <div className={styles.screenText}>
          <div className={styles.screenTitleRow}>
            <Heading className={styles.screenTitle}>{title}</Heading>
            {tag ? (
              <Badge size="sm" tone={tagTone} className={styles.screenTag}>
                {tag}
              </Badge>
            ) : null}
          </div>
          {description ? <p className={styles.screenDescription}>{description}</p> : null}
        </div>
        {copyText ? (
          <span className={styles.screenCopy}>
            <Button
              appearance="ghost"
              mode="neutral"
              size="sm"
              iconStart={copied ? "Check" : "Copy"}
              ariaLabel={copied ? "Copied" : `Copy the add command for ${title}`}
              onClick={copy}
            />
          </span>
        ) : null}
      </div>
      {href ? (
        <Link href={href} className={styles.screenHit} aria-label={`Open ${title}`} />
      ) : onSelect ? (
        <button
          type="button"
          className={styles.screenHit}
          aria-label={`Show ${title}`}
          aria-pressed={selected}
          onClick={onSelect}
        />
      ) : null}
    </article>
  );
}
