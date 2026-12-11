"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronRight, CircleCheck, Lightbulb, ListTree } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card } from "../Card";
import { Empty } from "../Empty";
import { Input } from "../Input";
import { Meter } from "../Meter";
import { SegmentedControl } from "../SegmentedControl";
import { Tag } from "../Tag";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import {
  LEVEL_LABEL,
  confidenceLevel,
  emptyTitle,
  filterAssumptions,
  focusAssumption,
  normalizeSteps,
  openCount,
  plural,
  redoCount,
  sortAssumptions,
  weakestOpen,
} from "./assumptionLog.logic";
import type { Assumption, AssumptionFilter, AssumptionLogProps, ConfidenceLevel } from "./AssumptionLog.types";
import styles from "./AssumptionLog.module.css";

export type {
  AssumptionLogProps,
  Assumption,
  AssumptionStatus,
  AssumptionFilter,
  AssumptionStep,
  ConfidenceLevel,
} from "./AssumptionLog.types";

// Colour only at the ends: amber says check this, green says likely fine; medium stays neutral.
const LEVEL_INTENT: Record<ConfidenceLevel, "warning" | "neutral" | "success"> = { low: "warning", medium: "neutral", high: "success" };

function Confidence({ value, quiet = false }: { value: number; quiet?: boolean }) {
  const level = confidenceLevel(value);
  const percent = Math.round(value * 100);
  return (
    <span className={cx(styles.confidence, styles[level])}>
      {quiet ? (
        // Inside a queue row Button the visible word names the confidence; the bar is decoration there.
        <span className={styles.meterSlot} aria-hidden="true">
          <Meter className={styles.meter} size="sm" value={percent} intent={LEVEL_INTENT[level]} label={`Confidence ${percent}%`} />
        </span>
      ) : (
        <Meter className={styles.meter} size="sm" value={percent} intent={LEVEL_INTENT[level]} label={`Confidence ${percent}%, ${LEVEL_LABEL[level]}`} />
      )}
      <span className={styles.level}>{`${LEVEL_LABEL[level]} ${percent}%`}</span>
    </span>
  );
}

function stepsLead(count: number) {
  return count > 0 ? `If this is wrong, the agent redoes ${plural(count, "step")}` : "Steps that use this guess";
}

/**
 * The guesses an agent made without asking, so a person can confirm or correct them before
 * they matter. DecisionCard covers the questions it does ask.
 */
export function AssumptionLog({
  items,
  title = "Assumptions",
  filter: filterProp,
  onFilterChange,
  onConfirm,
  onCorrect,
  compact = false,
  limit = 5,
  className,
  ref,
  ...rest
}: AssumptionLogProps) {
  const base = useId();
  const [innerFilter, setInnerFilter] = useState<AssumptionFilter>("open");
  const filter = filterProp ?? innerFilter;
  const [editing, setEditing] = useState<{ id: string; draft: string } | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const guessRef = useRef<HTMLParagraphElement | null>(null);
  const correctRef = useRef<HTMLButtonElement | null>(null);
  const queueRef = useRef<HTMLUListElement | null>(null);
  const quietRef = useRef<HTMLUListElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  // Where keyboard focus goes after the next render: the Input, the guess in focus, its Correct button,
  // or the first new row after "Show n more".
  const pendingFocus = useRef<"input" | "guess" | "correct" | { list: "queue" | "quiet"; index: number } | null>(null);
  // The focus block swaps with motion only after the person acts; the first render stays still.
  const [live, setLive] = useState(false);
  const open = openCount(items);

  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target === "input") {
      inputRef.current?.focus();
      inputRef.current?.select();
      return;
    }
    if (typeof target === "object") {
      const row = (target.list === "queue" ? queueRef : quietRef).current?.children[target.index] as HTMLElement | undefined;
      ((row?.querySelector("button") as HTMLElement | null) ?? row)?.focus();
      return;
    }
    const node = target === "correct" ? correctRef.current ?? guessRef.current : guessRef.current;
    if (node?.isConnected) node.focus();
    else bodyRef.current?.focus();
  });

  if (compact) {
    const weakest = weakestOpen(items);
    return (
      <section {...rest} {...nisthaAttr("assumptionlog", rest)} ref={ref} className={cx(styles.compact, className)} aria-label={title}>
        <Lightbulb size={16} strokeWidth={ICON_STROKE} className={styles.compactIcon} aria-hidden="true" />
        <Badge tone={open > 0 ? "warning" : "neutral"} appearance="soft" size="sm">
          {`${open} open`}
        </Badge>
        {weakest ? (
          <span className={styles.compactText}>
            <span className={styles.compactLead}>Weakest:</span> {weakest.text}
          </span>
        ) : (
          <span className={styles.compactText}>No open assumptions</span>
        )}
        {weakest ? <Confidence value={weakest.confidence} /> : null}
      </section>
    );
  }

  function setFilter(next: AssumptionFilter) {
    if (filterProp === undefined) setInnerFilter(next);
    setExpanded(false);
    setEditing(null);
    onFilterChange?.(next);
  }

  function bringIntoFocus(id: string) {
    setLive(true);
    pendingFocus.current = "guess";
    setEditing(null);
    setFocusId(id);
  }

  function confirm(id: string) {
    setLive(true);
    pendingFocus.current = "guess";
    setFocusId(null);
    onConfirm?.(id);
  }

  function startEdit(item: Assumption) {
    pendingFocus.current = "input";
    setEditing({ id: item.id, draft: item.correction ?? item.text });
  }

  function cancel() {
    pendingFocus.current = "correct";
    setEditing(null);
  }

  function save() {
    if (!editing) return;
    const draft = editing.draft.trim();
    if (!draft) return;
    setLive(true);
    pendingFocus.current = "guess";
    onCorrect?.(editing.id, draft);
    setFocusId(null);
    setEditing(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    } else if (event.key === "Enter") {
      event.preventDefault();
      save();
    }
  }

  function cap<T>(rows: T[]) {
    const capped = !expanded && limit > 0 && rows.length > limit;
    const visible = capped ? rows.slice(0, limit) : rows;
    return { visible, hidden: rows.length - visible.length };
  }

  function showMore(list: "queue" | "quiet", index: number) {
    pendingFocus.current = { list, index };
    setExpanded(true);
  }

  const sorted = sortAssumptions(items);
  const showsOpen = filter === "open" || filter === "all";
  const focus = showsOpen ? focusAssumption(items, focusId) : undefined;
  const queueRows = showsOpen ? sorted.filter((item) => item.status === "open" && item.id !== focus?.id) : [];
  const quietRows = filter === "open" ? [] : filterAssumptions(sorted, filter).filter((item) => item.status !== "open");
  const isEmpty = !focus && queueRows.length === 0 && quietRows.length === 0;
  const queue = cap(queueRows);
  const quiet = cap(quietRows);
  const filters: { value: AssumptionFilter; label: string }[] = [
    { value: "open", label: `Open ${open}` },
    { value: "confirmed", label: "Confirmed" },
    { value: "corrected", label: "Corrected" },
    { value: "all", label: "All" },
  ];

  function renderFocus(item: Assumption) {
    const steps = normalizeSteps(item.steps);
    const redo = redoCount(item.steps);
    const isEditing = editing?.id === item.id;
    const inputId = `${base}-edit`;
    const stepsId = `${base}-steps`;
    return (
      <div key={item.id} className={cx(styles.focus, live && styles.swap)}>
        <div className={styles.focusMeta}>
          <Confidence value={item.confidence} />
          {item.source ? <Tag size="sm">{item.source}</Tag> : null}
        </div>
        {isEditing ? (
          <div className={styles.edit}>
            <label htmlFor={inputId} className={styles.editLabel}>
              Correct: {item.text}
            </label>
            <Input
              ref={inputRef}
              id={inputId}
              size="sm"
              value={editing.draft}
              onChange={(draft) => setEditing({ id: item.id, draft })}
              onKeyDown={handleKeyDown}
            />
          </div>
        ) : (
          <p ref={guessRef} tabIndex={-1} className={styles.guess}>
            {item.text}
          </p>
        )}
        {steps.length > 0 ? (
          <div className={styles.stepsBlock}>
            <p id={stepsId} className={styles.stepsLead}>
              <span className={styles.leadIcon} aria-hidden="true">
                <ListTree size={14} strokeWidth={ICON_STROKE} />
              </span>
              {stepsLead(redo)}
            </p>
            <ol className={styles.steps} aria-labelledby={stepsId}>
              {steps.map((step, index) => (
                <li key={`${index}-${step.label}`} className={styles.step}>
                  {step.done ? (
                    <span className={styles.marker}>
                      <CircleCheck size={16} strokeWidth={ICON_STROKE} className={styles.markDone} aria-hidden="true" />
                    </span>
                  ) : (
                    <span className={styles.number} aria-hidden="true">
                      {index + 1}
                    </span>
                  )}
                  <span className={styles.srOnly}>{step.done ? "Done: " : "To run: "}</span>
                  {step.label}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        {isEditing ? (
          <span className={styles.actions}>
            <Button size="sm" appearance="ghost" mode="neutral" shortcut="Esc" onClick={cancel}>
              Cancel
            </Button>
            <Button size="sm" appearance="outline" mode="neutral" disabled={!editing.draft.trim()} onClick={save}>
              Save
            </Button>
          </span>
        ) : onConfirm || onCorrect ? (
          <span className={styles.actions}>
            {onCorrect ? (
              <Button ref={correctRef} size="sm" appearance="ghost" mode="neutral" iconStart="Pencil" onClick={() => startEdit(item)}>
                Correct
              </Button>
            ) : null}
            {onConfirm ? (
              <Button size="sm" appearance="outline" mode="neutral" iconStart="Check" onClick={() => confirm(item.id)}>
                Confirm
              </Button>
            ) : null}
          </span>
        ) : null}
      </div>
    );
  }

  function renderQuiet(item: Assumption) {
    const redo = redoCount(item.steps);
    return (
      <li key={item.id} tabIndex={-1} className={cx(styles.row, styles[item.status])}>
        {item.status === "corrected" && item.correction ? (
          <p className={styles.text}>
            <del className={styles.old}>
              <span className={styles.srOnly}>Was: </span>
              {item.text}
            </del>{" "}
            <ins className={styles.new}>
              <span className={styles.srOnly}>Now: </span>
              {item.correction}
            </ins>
          </p>
        ) : (
          <p className={styles.text}>{item.text}</p>
        )}
        <div className={styles.meta}>
          <Confidence value={item.confidence} />
          {item.source ? <Tag size="sm">{item.source}</Tag> : null}
          {item.status === "confirmed" ? <span className={styles.statusWord}>Confirmed</span> : null}
          {item.status === "corrected" ? (
            <span className={styles.statusWord}>Corrected{redo > 0 ? ` · agent will redo ${plural(redo, "step")}` : ""}</span>
          ) : null}
        </div>
      </li>
    );
  }

  const queueTitleId = `${base}-queue`;

  return (
    <Card {...rest} {...nisthaAttr("assumptionlog", rest)} ref={ref} aria-label={title} className={cx(styles.root, className)}>
      <div ref={bodyRef} tabIndex={-1} className={styles.body}>
        {/* Card's header slot takes Buttons only, so the title and the filter share a row here. */}
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <div className={styles.filterSlot}>
            <SegmentedControl
              size="sm"
              fullWidth
              ariaLabel="Show assumptions"
              items={filters}
              value={filter}
              onChange={(value) => setFilter(value as AssumptionFilter)}
            />
          </div>
        </div>

        {isEmpty ? (
          <Empty icon={Lightbulb} title={emptyTitle(filter)} description={filter === "open" ? "Every guess is confirmed or corrected." : undefined} />
        ) : null}

        {focus ? renderFocus(focus) : null}

        {queueRows.length > 0 ? (
          <div className={styles.queue}>
            <p id={queueTitleId} className={styles.queueTitle}>{`Then check · ${queueRows.length}`}</p>
            <ul ref={queueRef} className={styles.queueList} aria-labelledby={queueTitleId}>
              {queue.visible.map((item) => (
                <li key={item.id} className={styles.queueItem}>
                  <button type="button" className={styles.queueRow} onClick={() => bringIntoFocus(item.id)}>
                    <span className={styles.queueText}>{item.text}</span>
                    <Confidence value={item.confidence} quiet />
                    <ChevronRight size={16} strokeWidth={ICON_STROKE} className={styles.chevron} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {queue.hidden > 0 ? (
              <div className={styles.more}>
                <span className={styles.moreText}>{`Showing ${queue.visible.length} of ${queueRows.length}, weakest first`}</span>
                <Button size="sm" appearance="ghost" mode="neutral" onClick={() => showMore("queue", queue.visible.length)}>
                  {`Show ${queue.hidden} more`}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {quietRows.length > 0 ? (
          <>
            <ul ref={quietRef} className={cx(styles.list, showsOpen && styles.listAfter)}>
              {quiet.visible.map(renderQuiet)}
            </ul>
            {quiet.hidden > 0 ? (
              <div className={styles.more}>
                <span className={styles.moreText}>{`Showing ${quiet.visible.length} of ${quietRows.length}`}</span>
                <Button size="sm" appearance="ghost" mode="neutral" onClick={() => showMore("quiet", quiet.visible.length)}>
                  {`Show ${quiet.hidden} more`}
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </Card>
  );
}
