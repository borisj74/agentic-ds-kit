"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AgentPlan } from "../AgentPlan";
import { Alert } from "../Alert";
import { AUTONOMY_STOPS, AutonomyDial } from "../AutonomyDial";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { ChangeSummary } from "../ChangeSummary";
import { Field } from "../Field";
import { Textarea } from "../Textarea";
import { cx } from "../shared/cx";
import { DECISION_COPY, approveHint, planLead, planSummary, stepLanes } from "./planReview.logic";
import type { PlanReviewProps } from "./PlanReview.types";
import styles from "./PlanReview.module.css";
import { nisthaAttr } from "../shared/inspect";
import { KeyHint } from "../shared/ResolvedRow";
import { handleReviewKeys } from "../shared/reviewKeys";
import { useNarrow } from "../shared/useNarrow";

export type { PlanReviewProps, PlanReviewDecision, PlanReviewApproval } from "./PlanReview.types";

/**
 * Block: approve an agent's plan before it runs, as one AgentPlan card. The autonomy stops sit in its
 * header (AutonomyDial compact), what the plan changes in a band under it (ChangeSummary strip), each step
 * says whether it runs alone or waits for you at the chosen stop, and the decision is the card's footer:
 * Approve plan (the one solid primary), Request changes with a note, or Reject.
 */
export function PlanReview(props: PlanReviewProps) {
  const {
    planTitle,
    steps,
    onStepsChange,
    reorderable = false,
    agent,
    target,
    changes,
    changesTitle = "What the plan changes",
    changesPeriod,
    autonomy: autonomyProp,
    defaultAutonomy = "risk",
    onAutonomyChange,
    autonomyOptions = AUTONOMY_STOPS,
    stickyDecision = false,
    decisionPlacement = "card",
    decision = "pending",
    decisionNote,
    onApprove,
    onRequestChanges,
    onReject,
    title = "Plan review",
    showHeading = true,
    className,
    onKeyDown,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const decisionId = useId();
  const hintId = useId();
  const noteId = useId();
  const [innerAutonomy, setInnerAutonomy] = useState(defaultAutonomy);
  const autonomy = autonomyProp ?? innerAutonomy;
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const requestRef = useRef<HTMLButtonElement>(null);
  const pending = decision === "pending";
  const onPage = decisionPlacement === "page";
  // On the page the bar stacks under 40rem of its own width (--grid-breakpoint-sm) with 40px buttons.
  const { ref: barRef, narrow: barNarrow } = useNarrow<HTMLDivElement>(40);
  const buttonSize = onPage && barNarrow ? "lg" : "md";

  function changeAutonomy(next: string) {
    if (autonomyProp === undefined) setInnerAutonomy(next);
    onAutonomyChange?.(next);
  }

  function openNote() {
    setNoteOpen(true);
    // The field mounts on this render; focus it on the next frame.
    requestAnimationFrame(() => noteRef.current?.focus());
  }

  function closeNote() {
    setNoteOpen(false);
    setNote("");
    requestAnimationFrame(() => requestRef.current?.focus());
  }

  function sendNote() {
    const text = note.trim();
    if (!text) return;
    onRequestChanges?.(text);
    setNoteOpen(false);
    setNote("");
  }

  function noteKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeNote();
    } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      sendNote();
    }
  }

  const outcome = pending ? null : DECISION_COPY[decision];
  const canApprove = pending && !noteOpen && Boolean(onApprove) && steps.length > 0;

  // ⌘/Ctrl+Enter approves the plan, Escape rejects it, while focus is in the block. Text fields
  // (a step being edited, the note) keep both keys for themselves.
  function blockKeys(event: KeyboardEvent<HTMLElement>) {
    onKeyDown?.(event);
    if (!pending || noteOpen) return;
    if ((event.target as HTMLElement).closest?.("input, textarea, [contenteditable='true']")) return;
    handleReviewKeys(event, {
      onYes: canApprove ? () => onApprove?.({ autonomy, steps }) : undefined,
      onNo: onReject,
    });
  }

  const hint = approveHint(steps, autonomy);

  const decisionArea = (
    <section className={styles.decision} aria-labelledby={decisionId}>
      <h3 id={decisionId} className={styles.srOnly}>
        Your decision
      </h3>
      {outcome ? (
        <Alert variant={outcome.variant} title={outcome.title}>
          {decisionNote ?? hint}
        </Alert>
      ) : noteOpen ? (
        <div className={styles.note} onKeyDown={noteKeys}>
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
          <Field label="What should change?" htmlFor={noteId} hint="The agent revises the plan and asks again.">
            <Textarea
              id={noteId}
              ref={noteRef}
              rows={3}
              value={note}
              onChange={setNote}
              placeholder="e.g. Keep the limit per API key, not per IP."
            />
          </Field>
          <CardFooter
            className={styles.actions}
            end={
              <>
                <Button size={buttonSize} appearance="ghost" mode="neutral" shortcut="Esc" aria-keyshortcuts="Escape" onClick={closeNote}>
                  Cancel
                </Button>
                <Button
                  size={buttonSize}
                  appearance="outline"
                  mode="neutral"
                  shortcut="⌘⏎"
                  aria-keyshortcuts="Meta+Enter Control+Enter"
                  disabled={!note.trim()}
                  onClick={sendNote}
                >
                  Send request
                </Button>
              </>
            }
          />
        </div>
      ) : (
        <CardFooter
          className={styles.row}
          start={
            <div className={styles.hints}>
              <p id={hintId} className={styles.hintLine}>
                {hint}
              </p>
              <KeyHint>{onReject ? "⌘⏎ approve plan · Esc reject" : "⌘⏎ approve plan"}</KeyHint>
            </div>
          }
          end={
            <>
              {onReject ? (
                <Button size={buttonSize} appearance="outline" mode="neutral" aria-keyshortcuts="Escape" onClick={onReject}>
                  Reject
                </Button>
              ) : null}
              {onRequestChanges ? (
                <Button ref={requestRef} size={buttonSize} appearance="outline" mode="neutral" iconStart="MessageSquare" onClick={openNote}>
                  Request changes
                </Button>
              ) : null}
              {onApprove ? (
                <Button
                  size={buttonSize}
                  iconStart="Check"
                  aria-describedby={hintId}
                  aria-keyshortcuts="Meta+Enter Control+Enter"
                  disabled={steps.length === 0}
                  onClick={() => onApprove({ autonomy, steps })}
                >
                  Approve plan
                </Button>
              ) : null}
            </>
          }
        />
      )}
    </section>
  );

  return (
    <section
      {...rest}
      {...nisthaAttr("planreview", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={showHeading ? titleId : undefined}
      aria-label={showHeading ? undefined : title}
      onKeyDown={blockKeys}
    >
      {showHeading ? (
        <header className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{planLead(steps, agent, target)}</p>
        </header>
      ) : null}

      <AgentPlan
        title={planTitle}
        steps={steps}
        status={decision === "approved" ? "accepted" : "draft"}
        summary={planSummary(steps, autonomy)}
        editable={pending}
        reorderable={reorderable}
        onChange={pending ? onStepsChange : undefined}
        stickyFooter={onPage ? false : stickyDecision}
        headerEnd={
          <AutonomyDial
            layout="compact"
            value={autonomy}
            onValueChange={changeAutonomy}
            options={autonomyOptions}
            disabled={!pending}
            disabledReason={pending ? undefined : "Set when the plan was decided"}
          />
        }
        band={changes ? <ChangeSummary layout="strip" title={changesTitle} period={changesPeriod} items={changes} /> : undefined}
        lanes={stepLanes(steps, autonomy)}
        footer={onPage ? undefined : decisionArea}
      />
      {onPage ? (
        <div ref={barRef} className={styles.pageBar}>
          {decisionArea}
        </div>
      ) : null}
    </section>
  );
}
