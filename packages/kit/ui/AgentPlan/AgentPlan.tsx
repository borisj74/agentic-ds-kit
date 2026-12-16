"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { ChevronDown, CircleCheck, CirclePause, CircleX, ClipboardList, Play } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Checkbox } from "../Checkbox";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { Input } from "../Input";
import { Skeleton } from "../Skeleton";
import { Spinner } from "../Spinner";
import { BlurCrossfade } from "../BlurCrossfade";
import { formatElapsed, useStepTimes } from "./useStepTimes";
import { Textarea } from "../Textarea";
import { ToolCallCard } from "../ToolCallCard";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import type { AgentPlanProps, AgentPlanStatus, AgentPlanStep, AgentPlanStepLane, AgentPlanStepRisk } from "./AgentPlan.types";
import { LoadError } from "../LoadError";
import styles from "./AgentPlan.module.css";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import { useStatusChanges } from "../shared/useArrivals";

export type { AgentPlanProps, AgentPlanStatus, AgentPlanStep, AgentPlanStepLane, AgentPlanStepRisk } from "./AgentPlan.types";

type RowState = "numbered" | "done" | "current" | "failed" | "pending";

const STATUS_BADGE: Record<AgentPlanStatus, { label: string; tone: "neutral" | "primary" | "success" | "danger" }> = {
  drafting: { label: "Drafting", tone: "neutral" },
  draft: { label: "Draft", tone: "neutral" },
  accepted: { label: "Accepted", tone: "primary" },
  running: { label: "Running", tone: "primary" },
  complete: { label: "Complete", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};

/** Risk is named in words; the tone only backs the word up. */
const RISK_BADGE: Record<AgentPlanStepRisk, { label: string; tone: "neutral" | "warning" | "danger" }> = {
  low: { label: "Low risk", tone: "neutral" },
  medium: { label: "Medium risk", tone: "warning" },
  high: { label: "High risk", tone: "danger" },
};

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function rowState(status: AgentPlanStatus, index: number, currentIndex: number): RowState {
  if (status === "complete") return "done";
  if (status === "running" || status === "failed") {
    if (currentIndex === -1) return "numbered";
    if (index < currentIndex) return "done";
    if (index === currentIndex) return status === "failed" ? "failed" : "current";
    return "pending";
  }
  return "numbered";
}

/** "1 needs approval", "2 need approval". */
function approvalWord(count: number): string {
  return `${count} ${count === 1 ? "needs" : "need"} approval`;
}

function defaultSummary(status: AgentPlanStatus, steps: AgentPlanStep[], currentIndex: number): string {
  if (status === "drafting") return "reading the task";
  const total = plural(steps.length, "step");
  if (status === "complete") return `${total} · all done`;
  if (status === "running" || status === "failed") {
    const done = Math.max(0, currentIndex);
    const current = steps[currentIndex];
    const tail = status === "failed" ? "1 failed" : current?.needsApproval ? "1 waiting" : "1 running";
    return `${total} · ${done} done · ${tail}`;
  }
  const approvals = steps.filter((step) => step.needsApproval).length;
  return approvals ? `${total} · ${approvalWord(approvals)}` : total;
}

/** One status set across the run components: Queued, Running, Needs you, Done, Failed. */
function stepWord(state: RowState, needsApproval?: boolean): string | undefined {
  if (state === "done") return "Done";
  if (state === "failed") return "Failed";
  if (state === "current") return needsApproval ? "Needs you" : "Running";
  if (state === "pending") return "Queued";
  return undefined;
}

function liveText(status: AgentPlanStatus, steps: AgentPlanStep[], currentIndex: number): string {
  const current = steps[currentIndex];
  if (status === "complete") return "Plan complete";
  if (!current) return "";
  const where = `Step ${currentIndex + 1} of ${steps.length}`;
  if (status === "failed") return `${where} failed: ${current.label}`;
  if (status === "running") return `${where} ${current.needsApproval ? "needs you" : "running"}: ${current.label}`;
  return "";
}

function Marker({ state, index, draw }: { state: RowState; index: number; draw?: boolean }) {
  if (state === "done") return <CircleCheck size={16} strokeWidth={ICON_STROKE} className={cx(styles.markDone, draw && motion.strokeDraw)} aria-hidden="true" />;
  if (state === "failed") return <CircleX size={16} strokeWidth={ICON_STROKE} className={cx(styles.markFailed, draw && motion.strokeDraw)} aria-hidden="true" />;
  return (
    <span className={cx(styles.number, state === "current" && styles.numberCurrent)} aria-hidden="true">
      {index + 1}
    </span>
  );
}

/** lanes: where a step runs at the chosen autonomy. "Runs alone" is quiet text; "Waits for you" is a warning Badge. */
function Lane({ lane }: { lane?: AgentPlanStepLane }) {
  if (lane === "waits") {
    return (
      <Badge tone="warning" size="sm" icon="CirclePause">
        Waits for you
      </Badge>
    );
  }
  if (lane === "alone") {
    return (
      <span className={styles.laneAlone}>
        <Play size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        Runs alone
      </span>
    );
  }
  return null;
}

function StepForm({
  step,
  index,
  onSave,
  onCancel,
}: {
  step: AgentPlanStep;
  index: number;
  onSave: (step: AgentPlanStep) => void;
  onCancel: () => void;
}) {
  const base = useId();
  const [label, setLabel] = useState(step.label);
  const [tool, setTool] = useState(step.tool ?? "");
  const [note, setNote] = useState(step.note ?? "");
  const [needsApproval, setNeedsApproval] = useState(Boolean(step.needsApproval));

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!label.trim()) return;
    onSave({ ...step, label: label.trim(), tool: tool.trim() || undefined, note: note.trim() || undefined, needsApproval });
  }

  return (
    <form
      className={styles.form}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
      aria-label={`Edit step ${index + 1}`}
    >
      <span className={styles.number} aria-hidden="true">
        {index + 1}
      </span>
      <div className={styles.formFields}>
        <Field label="Step" htmlFor={`${base}-label`}>
          <Input id={`${base}-label`} size="sm" value={label} onChange={setLabel} autoFocus />
        </Field>
        <Field label="Tool" htmlFor={`${base}-tool`}>
          <Input id={`${base}-tool`} size="sm" value={tool} onChange={setTool} className={styles.monoField} />
        </Field>
        <Field label="Note" htmlFor={`${base}-note`}>
          <Textarea id={`${base}-note`} size="sm" rows={2} value={note} onChange={setNote} />
        </Field>
        <Checkbox
          id={`${base}-approval`}
          size="sm"
          label="Needs approval before it runs"
          checked={needsApproval}
          onChange={setNeedsApproval}
        />
        <div className={styles.formActions}>
          <Button size="sm" appearance="ghost" mode="neutral" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" appearance="outline" mode="neutral" type="submit" shortcut="⏎">
            Save step
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * What the agent intends to do, before or during a run. People accept, edit or skip steps.
 * AgentTrail shows what already happened.
 */
export function AgentPlan({
  title,
  steps,
  status = "draft",
  currentStepId,
  summary,
  footerNote,
  trace,
  headerEnd,
  band,
  lanes,
  footer,
  waitingLabel = "Waiting for your OK",
  editable = true,
  reorderable = false,
  onChange,
  onAccept,
  acceptLabel = "Accept plan",
  onDeny,
  denyLabel = "Deny",
  maxVisibleSteps,
  stickyFooter = false,
  approvalLinks = false,
  onRun,
  onEdit,
  onSkipStep,
  onStop,
  onRetryStep,
  onViewTrail,
  onDraft,
  collapsed = false,
  onCollapsedChange,
  className,
  ref,
  ...rest
}: AgentPlanProps) {
  const titleId = useId();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [moveNote, setMoveNote] = useState("");
  const [showAll, setShowAll] = useState(false);
  // After the step form closes, focus goes back to the control that opened it.
  const returnFocus = useRef<string | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const setReturnFocus = (key: string) => {
    returnFocus.current = key;
  };

  useEffect(() => {
    const key = returnFocus.current;
    if (!key) return;
    returnFocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-plan-focus="${CSS.escape(key)}"]`)?.focus();
  });
  const currentIndex = currentStepId ? steps.findIndex((step) => step.id === currentStepId) : -1;
  const elapsed = useStepTimes(status === "running", currentIndex >= 0 ? currentStepId : undefined);
  // A step that turns done or failed live draws its check or cross in once; a first load stays still.
  const changed = useStatusChanges(steps.map((step, index) => [step.id, rowState(status, index, currentIndex)] as const));
  const canEdit = status === "draft" && editable && Boolean(onChange);
  const canMove = canEdit && reorderable && steps.length > 1;
  const approvalCount = steps.filter((step) => step.needsApproval).length;
  const firstApproval = steps.findIndex((step) => step.needsApproval);
  const linkApprovals = approvalLinks && status === "draft" && approvalCount > 0 && summary === undefined;
  const stepDomId = (id: string) => `${titleId}-step-${id}`;
  // Fold only when two or more steps would hide; the current or failed step always shows.
  const foldAt = maxVisibleSteps !== undefined && !editingId && !adding ? Math.max(maxVisibleSteps, currentIndex + 1, 1) : steps.length;
  const folded = !showAll && steps.length - foldAt >= 2;
  const shownSteps = folded ? steps.slice(0, foldAt) : steps;
  const line = linkApprovals ? (
    <>
      {plural(steps.length, "step")} ·{" "}
      <a
        href={`#${stepDomId(steps[firstApproval].id)}`}
        className={styles.summaryLink}
        onClick={(event) => {
          event.preventDefault();
          jumpToStep(steps[firstApproval].id, firstApproval);
        }}
      >
        {approvalWord(approvalCount)}
      </a>
    </>
  ) : (
    (summary ?? defaultSummary(status, steps, currentIndex))
  );

  /** Opens the fold if needed, then scrolls the step into view and focuses it. */
  function jumpToStep(id: string, index: number) {
    if (index >= foldAt) setShowAll(true);
    requestAnimationFrame(() => {
      const row = rootRef.current?.querySelector<HTMLElement>(`#${CSS.escape(stepDomId(id))}`);
      if (!row) return;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      row.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
      row.focus({ preventScroll: true });
    });
  }
  const badge = STATUS_BADGE[status];
  const empty = status === "draft" && steps.length === 0 && !adding;

  // Collapsed is the open card's header on its own, at the same width, so nothing jumps.
  const header = (open: boolean) => {
    const main = (
      <>
      <div className={styles.titleRow}>
        <ClipboardList size={16} strokeWidth={ICON_STROKE} className={styles.titleIcon} aria-hidden="true" />
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        <Badge tone={badge.tone} size="sm">
          {badge.label}
        </Badge>
        {onCollapsedChange ? (
          <button
            type="button"
            className={cx(styles.expand, open && styles.expandOpen)}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} plan: ${title}`}
            onClick={() => onCollapsedChange(open)}
          >
            <ChevronDown size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <p className={styles.summary}>{line}</p>
      {trace ? <div className={styles.trace}>{trace}</div> : null}
      </>
    );
    // headerEnd: the header splits into the title block and the slot at its end.
    if (open && headerEnd) {
      return (
        <header className={cx(styles.header, styles.headerSplit)}>
          <div className={styles.headerMain}>{main}</div>
          <div className={styles.headerEnd}>{headerEnd}</div>
        </header>
      );
    }
    return <header className={styles.header}>{main}</header>;
  };

  if (collapsed) {
    return (
      <section {...rest} {...nisthaAttr("agentplan", rest)} ref={ref} className={cx(styles.plan, styles.collapsed, className)} aria-labelledby={titleId}>
        {header(false)}
      </section>
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || editingId || adding) return;
    if (status === "draft" && onAccept && steps.length > 0) {
      event.preventDefault();
      onAccept();
    } else if (status === "accepted" && onRun) {
      event.preventDefault();
      onRun();
    }
  }

  function saveStep(next: AgentPlanStep) {
    onChange?.(steps.map((step) => (step.id === next.id ? next : step)));
    setEditingId(null);
    setReturnFocus(`edit-${next.id}`);
  }

  function addStep(next: AgentPlanStep) {
    onChange?.([...steps, next]);
    setAdding(null);
    setReturnFocus("add");
  }

  function moveStep(index: number, by: -1 | 1) {
    const to = index + by;
    if (to < 0 || to >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(index, 1);
    next.splice(to, 0, moved);
    onChange?.(next);
    setMoveNote(`${moved.label} moved to step ${to + 1} of ${steps.length}`);
    // Keep focus on the same arrow; at the top or bottom it is disabled, so take the other one.
    const edge = to === 0 || to === steps.length - 1;
    const dir = by === -1 ? "up" : "down";
    setReturnFocus(`${edge ? (dir === "up" ? "down" : "up") : dir}-${moved.id}`);
  }

  const current = steps[currentIndex];
  const hasLanes = lanes !== undefined;
  const addStepButton = canEdit ? (
    <Button
      size="sm"
      appearance="ghost"
      mode="neutral"
      iconStart="Plus"
      data-plan-focus="add"
      onClick={() => {
        setEditingId(null);
        setAdding(`step-${steps.length + 1}-${Date.now().toString(36)}`);
      }}
    >
      Add step
    </Button>
  ) : null;

  return (
    <section
      {...rest} {...nisthaAttr("agentplan", rest)}
      ref={mergeRefs(rootRef, ref)}
      className={cx(styles.plan, canMove && styles.reorderable, Boolean(headerEnd || band || hasLanes || footer) && styles.slotted, hasLanes && styles.laned, className)}
      aria-labelledby={titleId}
      aria-busy={status === "drafting" || undefined}
      onKeyDown={handleKeyDown}
    >
      {header(true)}

      {band ? <div className={styles.band}>{band}</div> : null}

      {status === "drafting" ? (
        <div className={styles.loading}>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className={styles.skeletonRow}>
              <Skeleton shape="circle" width="var(--space-5)" />
              <div className={styles.skeletonText}>
                <Skeleton width={row % 2 ? "60%" : "85%"} />
                <Skeleton width="45%" size="sm" />
              </div>
            </div>
          ))}
        </div>
      ) : empty ? (
        <Empty
          icon="ClipboardList"
          title="No plan yet"
          description="Describe the task and the agent drafts steps you can edit before it runs."
          actions={
            onDraft ? (
              <Button size="sm" appearance="outline" mode="neutral" iconStart="Plus" onClick={onDraft}>
                Draft a plan
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ol className={styles.steps}>
          {shownSteps.map((step, index) => {
            if (editingId === step.id) {
              return (
                <li key={step.id} className={styles.editing}>
                  <StepForm step={step} index={index} onSave={saveStep} onCancel={() => {
                      setEditingId(null);
                      setReturnFocus(`edit-${step.id}`);
                    }} />
                </li>
              );
            }
            const state = rowState(status, index, currentIndex);
            const waiting = state === "current" && step.needsApproval;
            const showsApproval = Boolean(step.needsApproval) && state !== "done" && !hasLanes;
            const riskInDetail = showsApproval && step.risk ? RISK_BADGE[step.risk].label : undefined;
            const word = stepWord(state, step.needsApproval);
            const calls = step.calls ?? [];
            const took = elapsed(step.id);
            const rowActions = canEdit ? (
              <span className={styles.rowActions}>
                {canMove ? (
                  <>
                    <Button
                      size="sm"
                      appearance="ghost"
                      mode="neutral"
                      iconStart="ArrowUp"
                      data-plan-focus={`up-${step.id}`}
                      ariaLabel={`Move step ${index + 1} up: ${step.label}`}
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                    />
                    <Button
                      size="sm"
                      appearance="ghost"
                      mode="neutral"
                      iconStart="ArrowDown"
                      data-plan-focus={`down-${step.id}`}
                      ariaLabel={`Move step ${index + 1} down: ${step.label}`}
                      disabled={index === steps.length - 1}
                      onClick={() => moveStep(index, 1)}
                    />
                  </>
                ) : null}
                <Button
                  size="sm"
                  appearance="ghost"
                  mode="neutral"
                  iconStart="Pencil"
                  data-plan-focus={`edit-${step.id}`}
                  ariaLabel={`Edit step ${index + 1}: ${step.label}`}
                  onClick={() => {
                    setAdding(null);
                    setEditingId(step.id);
                  }}
                />
                <Button
                  size="sm"
                  appearance="ghost"
                  mode="neutral"
                  iconStart="X"
                  ariaLabel={`Remove step ${index + 1}: ${step.label}`}
                  onClick={() => onChange?.(steps.filter((item) => item.id !== step.id))}
                />
              </span>
            ) : null;
            return (
              <li
                key={step.id}
                id={stepDomId(step.id)}
                tabIndex={-1}
                className={cx(
                  styles.step,
                  styles[state],
                  state === "current" && !waiting && styles.pulsing,
                  status === "failed" && state === "pending" && styles.afterFailed,
                )}
                style={{ "--plan-row": Math.min(index, 8) } as CSSProperties}
                aria-current={state === "current" || state === "failed" ? "step" : undefined}
              >
                <span className={styles.marker}>
                  <BlurCrossfade contentKey={state} className={styles.markerFade}>
                    <Marker state={state} index={index} draw={changed.has(step.id)} />
                  </BlurCrossfade>
                </span>
                <div className={styles.stepBody}>
                  <div className={styles.stepRow}>
                    <span className={styles.label}>{step.label}</span>
                    {/* With lanes the lane carries the step; only High risk keeps its Badge. Without lanes, a
                        step that shows the Approval Badge says its risk in words on the detail line instead. */}
                    {step.risk && (hasLanes ? step.risk === "high" : !showsApproval) ? (
                      <Badge tone={RISK_BADGE[step.risk].tone} size="sm" className={styles.approval}>
                        {RISK_BADGE[step.risk].label}
                      </Badge>
                    ) : null}
                    {showsApproval ? (
                      <Badge tone="warning" size="sm" className={styles.approval}>
                        Approval
                      </Badge>
                    ) : null}
                    {/* The marker carries the state; the word stays for screen readers. Tool calls stay visible.
                        With no calls, only the screen-reader word renders: it is absolutely positioned, so it
                        takes no flex space or gap and the label keeps its room. */}
                    {took !== undefined ? (
                      <span className={styles.elapsed} aria-hidden={state === "current" || undefined}>
                        {formatElapsed(took)}
                      </span>
                    ) : null}
                    {word && calls.length ? (
                      <span className={cx(styles.stepStatus, styles[`word-${state}`])}>
                        <span className={styles.srOnly}>{word}</span>
                        {plural(calls.length, "call")}
                      </span>
                    ) : word ? (
                      <span className={styles.srOnly}>{word}</span>
                    ) : null}
                    {canEdit && !hasLanes ? rowActions : null}
                  </div>
                  {step.tool || step.target || riskInDetail ? (
                    <p className={styles.detail}>
                      {step.tool ? <span className={styles.tool}>{step.tool}</span> : null}
                      {step.tool && step.target ? <span aria-hidden="true">·</span> : null}
                      {step.target ? <span>{step.target}</span> : null}
                      {riskInDetail && (step.tool || step.target) ? <span aria-hidden="true">·</span> : null}
                      {riskInDetail ? <span>{riskInDetail}</span> : null}
                    </p>
                  ) : null}
                  {step.why ? <p className={styles.why}>{step.why}</p> : null}
                  {waiting ? (
                    <p className={styles.waiting}>
                      <CirclePause size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                      {waitingLabel}
                    </p>
                  ) : null}
                  {state === "failed" && step.error ? <LoadError size="sm" message={step.error} /> : null}
                  {calls.length ? (
                    <ToolCallCard
                      className={styles.calls}
                      calls={calls}
                      groupTitle={`Step ${index + 1} tools`}
                      defaultExpanded={state === "current" || state === "failed"}
                    />
                  ) : null}
                </div>
                {hasLanes ? (
                  <span className={styles.lane}>
                    <Lane lane={lanes[step.id]} />
                  </span>
                ) : null}
                {hasLanes && rowActions ? <span className={styles.laneActions}>{rowActions}</span> : null}
              </li>
            );
          })}
          {folded ? (
            <li className={styles.more}>
              <Button
                size="sm"
                appearance="ghost"
                mode="neutral"
                iconStart="ChevronDown"
                onClick={() => {
                  setShowAll(true);
                  // The row goes away; focus moves to the first step it showed.
                  const next = steps[foldAt];
                  if (next) requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`#${CSS.escape(stepDomId(next.id))}`)?.focus());
                }}
              >
                {`Show all ${steps.length} steps`}
              </Button>
            </li>
          ) : null}
          {adding ? (
            <li className={styles.editing}>
              <StepForm
                step={{ id: adding, label: "" }}
                index={steps.length}
                onSave={addStep}
                onCancel={() => {
                  setAdding(null);
                  setReturnFocus("add");
                }}
              />
            </li>
          ) : null}
        </ol>
      )}

      {footer !== undefined && status !== "drafting" ? (
        // footer slot: a rule above, Add step and a divider, then the host's content (its own actions).
        <div className={cx(styles.slotFooter, stickyFooter && styles.footerSticky)} data-plan-footer="">
          {addStepButton ? (
            <>
              <span className={styles.slotAdd}>{addStepButton}</span>
              <span className={styles.slotDivider} aria-hidden="true" />
            </>
          ) : null}
          <div className={styles.slotContent}>{footer}</div>
        </div>
      ) : status !== "drafting" && !empty ? (
        // Kit CardFooter: divider always, the note or Add step on the left, actions on the right.
        <div className={cx(styles.footer, stickyFooter && styles.footerSticky)} data-plan-footer="">
          {status === "draft" ? (
            <CardFooter
              start={
                addStepButton ? (
                  addStepButton
                ) : footerNote ? (
                  <span className={styles.note}>{footerNote}</span>
                ) : linkApprovals ? (
                  <span className={styles.approvalNote}>
                    {`${plural(approvalCount, "step")} ${approvalCount === 1 ? "needs" : "need"} your approval`}
                  </span>
                ) : null
              }
              end={
                onAccept || onDeny ? (
                  <>
                    {onDeny ? (
                      <Button size="md" appearance="outline" mode="neutral" onClick={onDeny}>
                        {denyLabel}
                      </Button>
                    ) : null}
                    {onAccept ? (
                      <Button
                        size="md"
                        appearance={editingId || adding ? "outline" : "solid"}
                        mode="primary"
                        shortcut="⌘⏎"
                        aria-keyshortcuts="Meta+Enter Control+Enter"
                        onClick={onAccept}
                        data-plan-accept=""
                      >
                        {acceptLabel}
                      </Button>
                    ) : null}
                  </>
                ) : null
              }
            />
          ) : (
            <CardFooter
              start={footerNote ? <span className={styles.note}>{footerNote}</span> : null}
              end={
                <>
                  {status === "accepted" ? (
                    <>
                      {onEdit ? (
                        <Button size="sm" appearance="ghost" mode="neutral" iconStart="Pencil" onClick={onEdit}>
                          Edit
                        </Button>
                      ) : null}
                      {onRun ? (
                        <Button
                          size="sm"
                          appearance="outline"
                          mode="neutral"
                          iconStart="ArrowRight"
                          shortcut="⌘⏎"
                          aria-keyshortcuts="Meta+Enter Control+Enter"
                          onClick={onRun}
                        >
                          Run
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                  {(status === "running" || status === "failed") && current && onSkipStep ? (
                    <Button size="sm" appearance="ghost" mode="neutral" iconStart="SkipForward" onClick={() => onSkipStep(current.id)}>
                      Skip step
                    </Button>
                  ) : null}
                  {status === "running" && onStop ? (
                    <Button size="sm" appearance="outline" mode="danger" iconStart="Square" onClick={onStop}>
                      Stop
                    </Button>
                  ) : null}
                  {status === "failed" && current && onRetryStep ? (
                    <Button size="sm" appearance="outline" mode="neutral" iconStart="RotateCcw" onClick={() => onRetryStep(current.id)}>
                      Retry step
                    </Button>
                  ) : null}
                  {status === "complete" && onViewTrail ? (
                    <Button size="sm" appearance="ghost" mode="neutral" iconStart="ArrowRight" onClick={onViewTrail}>
                      View trail
                    </Button>
                  ) : null}
                </>
              }
            />
          )}
        </div>
      ) : null}

      <p className={styles.srOnly} aria-live="polite">
        {liveText(status, steps, currentIndex) || moveNote}
      </p>

      {status === "drafting" ? (
        <div className={styles.footer}>
          <CardFooter start={<Spinner size="sm" label="Drafting plan…" className={styles.drafting} />} />
        </div>
      ) : null}
    </section>
  );
}
