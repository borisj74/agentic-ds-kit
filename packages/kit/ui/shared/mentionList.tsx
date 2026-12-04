"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { cx } from "./cx";
import styles from "./mentionList.module.css";

/**
 * Internal: the listbox behind "@" mentions (CommentThread, Chat) and "/" commands (Chat). The field
 * keeps focus and points at the active row with aria-activedescendant; the list never takes focus.
 */

export interface TriggerOption {
  id: string;
  label: string;
  /** Short text at the row's end, like a role or a kind. */
  meta?: string;
  /** An Avatar or icon before the label. */
  leading?: ReactNode;
}

/**
 * The "<trigger>query" being typed just before the caret, or null. The trigger starts the text or
 * follows whitespace. Stops at a newline or a second space.
 */
export function triggerQuery(text: string, caret: number, trigger: string): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf(trigger);
  if (at < 0) return null;
  if (at > 0 && !/\s/.test(before[at - 1])) return null;
  const query = before.slice(at + trigger.length);
  if (/\n/.test(query) || (query.match(/ /g)?.length ?? 0) > 1 || query.startsWith(" ")) return null;
  return { start: at, query };
}

/** Options whose label starts with the query, or has a word that does. */
export function matchOptions<T extends { label: string }>(options: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...options];
  return options.filter((option) => {
    const label = option.label.toLowerCase();
    return label.startsWith(q) || label.split(/\s+/).some((word) => word.startsWith(q));
  });
}

/**
 * Arrow keys move, Enter or Tab picks, Escape closes and keeps the typed text. Returns true when the
 * key was the list's (the caller then stops its own handling).
 */
export function triggerListKeys(
  event: KeyboardEvent<HTMLElement>,
  list: { count: number; active: number; setActive: (index: number) => void; pick: (index: number) => void; close: () => void },
): boolean {
  if (list.count === 0) return false;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    list.setActive((list.active + step + list.count) % list.count);
    return true;
  }
  if ((event.key === "Enter" || event.key === "Tab") && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    list.pick(list.active);
    return true;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    list.close();
    return true;
  }
  return false;
}

/** The id the field's aria-activedescendant points at for one row. */
export const triggerOptionId = (listId: string, optionId: string) => `${listId}-${optionId}`;

export function TriggerList({
  id,
  label,
  options,
  active,
  onActiveChange,
  onPick,
}: {
  id: string;
  label: string;
  options: readonly TriggerOption[];
  active: number;
  onActiveChange: (index: number) => void;
  onPick: (index: number) => void;
}) {
  return (
    <ul id={id} role="listbox" aria-label={label} className={styles.list}>
      {options.map((option, index) => (
        <li
          key={option.id}
          id={triggerOptionId(id, option.id)}
          role="option"
          aria-selected={index === active}
          className={cx(styles.option, index === active && styles.active)}
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => onActiveChange(index)}
          onClick={() => onPick(index)}
        >
          {option.leading}
          <span className={styles.name}>{option.label}</span>
          {option.meta ? <span className={styles.meta}>{option.meta}</span> : null}
        </li>
      ))}
    </ul>
  );
}
