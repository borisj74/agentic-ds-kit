import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { ToolCall } from "../ToolCallCard/ToolCallCard.types";

export type AgentPlanStatus = "drafting" | "draft" | "accepted" | "running" | "complete" | "failed";

/** How much harm a step can do if it goes wrong. Shown as a word Badge: Low, Medium or High risk. */
export type AgentPlanStepRisk = "low" | "medium" | "high";

export interface AgentPlanStep {
  id: string;
  label: string;
  /** Tool the step calls, e.g. "edit_file". Shown in mono. */
  tool?: string;
  /** What the tool acts on, e.g. "invoice.ts, tax.ts". */
  target?: string;
  /** Free-text instruction for the agent. Edited in the step form. */
  note?: string;
  /** The run pauses here for the person's OK. */
  needsApproval?: boolean;
  /** How much harm the step can do. Shown as a "Low risk" / "Medium risk" / "High risk" Badge. Nothing when unset. With lanes only High shows. */
  risk?: AgentPlanStepRisk;
  /** One short line on why the agent takes this step, under the tool line. Nothing when unset. */
  why?: string;
  /** Failure detail for the current step when status is failed, e.g. "3 tests failed · exit code 1". */
  error?: string;
  /** Tool calls this step made, shown under it as one ToolCallCard group row. */
  calls?: ToolCall[];
}

/** Where a step runs at the chosen autonomy: on its own, or paused for the person's OK. */
export type AgentPlanStepLane = "alone" | "waits";

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AgentPlanOwnedKeys = "children" | "title" | "aria-labelledby" | "onChange" | "onKeyDown";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AgentPlanProps extends Omit<ComponentPropsWithoutRef<"section">, AgentPlanOwnedKeys> {
  title: string;
  steps: AgentPlanStep[];
  status?: AgentPlanStatus;
  /** The step that runs now (running) or stopped (failed). */
  currentStepId?: string;
  /** Line under the summary. Default: derived, e.g. "5 steps · 2 need approval". */
  summary?: string;
  /** Mono note at the start of the footer, e.g. "accepted 14:02" or "3 of 5 · 1m 48s". */
  footerNote?: string;
  /** Header slot under the summary, for a compact TraceWaterfall: time and cost so far. */
  trace?: ReactNode;
  /**
   * Opt-in slot beside the title and summary, at the header's end, e.g. a compact AutonomyDial. Below
   * 40rem of card width it moves under the title. Nothing when unset.
   */
  headerEnd?: ReactNode;
  /**
   * Opt-in full-width band between the header and the steps, on the subtle surface with a rule above
   * and below, e.g. a ChangeSummary strip. Nothing when unset.
   */
  band?: ReactNode;
  /**
   * Opt-in lane per step, keyed by step id: "alone" shows "Runs alone", "waits" shows a "Waits for you"
   * Badge, before Edit and Remove (under the why line below 40rem). While lanes show, the Approval
   * badge is hidden: the lane says it. Low and Medium risk Badges hide too; High risk keeps its Badge.
   * Steps without an entry get an empty lane. Nothing when unset.
   */
  lanes?: Record<string, AgentPlanStepLane>;
  /**
   * Opt-in draft footer content after Add step, behind a divider, e.g. a decision with its buttons.
   * With it the footer gets a rule above it; below 40rem Add step moves under the steps and the
   * footer content takes the full width. Replaces onAccept / onDeny's buttons. Nothing when unset.
   */
  footer?: ReactNode;
  /** Under a current step that needs approval. */
  waitingLabel?: string;
  /** Draft only: per-step Edit and Remove, plus Add step. Needs onChange. Default true. */
  editable?: boolean;
  /** Draft only, with onChange and editable: Move up / Move down buttons per step, so the order changes by keyboard. Default false. */
  reorderable?: boolean;
  onChange?: (steps: AgentPlanStep[]) => void;
  /** Draft: the solid primary. ⌘/Ctrl+Enter inside the card. */
  onAccept?: () => void;
  /** Draft: the solid primary's label. Default "Accept plan". */
  acceptLabel?: string;
  /** Draft: an outline neutral button before the primary, like Deny. Shown only when set. */
  onDeny?: () => void;
  /** Label for onDeny. Default "Deny". */
  denyLabel?: string;
  /**
   * Fold a long plan: show the first maxVisibleSteps, then a "Show all N steps" row. Folds only when
   * two or more steps would hide, so one step is never hidden behind a button. The current or failed
   * step always shows. Off while a step form is open. Default: every step.
   */
  maxVisibleSteps?: number;
  /** The footer sticks to the bottom of the nearest scroll area while the card is in view, so its actions stay reachable on a tall plan. Default false. */
  stickyFooter?: boolean;
  /**
   * Draft: the summary's approval count ("1 need approval") is a link that opens and focuses the first
   * step needing approval, and the footer says "1 step needs your approval" when it has no other note.
   * Default false.
   */
  approvalLinks?: boolean;
  /** Accepted: starts the run. ⌘/Ctrl+Enter inside the card. */
  onRun?: () => void;
  /** Accepted: back to draft. */
  onEdit?: () => void;
  onSkipStep?: (stepId: string) => void;
  onStop?: () => void;
  onRetryStep?: (stepId: string) => void;
  /** Complete: open the Agent Trail of the run. */
  onViewTrail?: () => void;
  /** Empty: ask the agent for a plan. */
  onDraft?: () => void;
  /** One-line summary row. Pair with onCollapsedChange to let people open it. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  ref?: Ref<HTMLElement>;
}
