import type { ComponentPropsWithoutRef, Ref } from "react";
import type { AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import type { AutonomyStop } from "../AutonomyDial/AutonomyDial.types";
import type { ChangeItem } from "../ChangeSummary/ChangeSummary.types";

/** Where the review stands. Anything but pending locks the plan and shows the outcome. */
export type PlanReviewDecision = "pending" | "approved" | "changes-requested" | "rejected";

/** What Approve hands back: the autonomy stop chosen and the steps as approved. */
export interface PlanReviewApproval {
  autonomy: string;
  steps: AgentPlanStep[];
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type PlanReviewOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface PlanReviewProps extends Omit<ComponentPropsWithoutRef<"section">, PlanReviewOwnedKeys> {
  /** The plan's title, e.g. "Add rate limiting to the public API". Shown on the AgentPlan card. */
  planTitle: string;
  /** AgentPlan steps: { id, label, tool?, target?, note?, needsApproval? }[]. */
  steps: AgentPlanStep[];
  /** Step edits from the plan (Save step, Remove, Add step). Without it the steps are read-only. */
  onStepsChange?: (steps: AgentPlanStep[]) => void;
  /** Move up / Move down on each step while pending (AgentPlan reorderable). Needs onStepsChange. Default false. */
  reorderable?: boolean;
  /** Who proposed the plan, e.g. "Backend agent". Used in the lead line. */
  agent?: string;
  /** What the plan acts on, e.g. "acme/api". Shown in the lead and on the AutonomyDial. */
  target?: string;
  /** What the plan expects to change: ChangeSummary items (before → after, delta, sentiment). */
  changes?: ChangeItem[];
  /** ChangeSummary title. Default "What the plan changes". */
  changesTitle?: string;
  /** ChangeSummary period line, e.g. "Expected after the run". */
  changesPeriod?: string;
  /** Controlled autonomy stop id. */
  autonomy?: string;
  /** Uncontrolled starting autonomy. Default "risk". */
  defaultAutonomy?: string;
  onAutonomyChange?: (autonomy: string) => void;
  /** AutonomyDial stops. Default the kit's AUTONOMY_STOPS (ask · risk · tell · run). */
  autonomyOptions?: AutonomyStop[];
  /** Pin the decision row to the bottom of the scroll area, so Approve plan stays in reach on long plans and phones. Default false. */
  stickyDecision?: boolean;
  /**
   * Where the decision sits. "card" (default): the plan card's footer, after Add step. "page": a bar after
   * the card, pinned to the bottom of the page's scroll area and as wide as the page panel (it bleeds
   * through layout-content's inline padding); below 40rem of its width the buttons stack full width with
   * Approve plan first, at size lg. For a block placed straight in layout-content; stickyDecision is
   * ignored with "page".
   */
  decisionPlacement?: "card" | "page";
  /** Where the review stands. Default "pending". */
  decision?: PlanReviewDecision;
  /** One line under the outcome, e.g. "by you · 14:02". */
  decisionNote?: string;
  /** Approve plan: the view's one solid primary. Gets the chosen autonomy and the steps. */
  onApprove?: (approval: PlanReviewApproval) => void;
  /** Request changes: the note the person wrote for the agent. */
  onRequestChanges?: (note: string) => void;
  /** Reject the plan. */
  onReject?: () => void;
  /** Block heading, best as the question, e.g. "Run this plan to close INV-1842?". Default "Plan review". */
  title?: string;
  /**
   * Show the block's h2 (title) and the lead under it. Default true. Pass false when the page title
   * already asks the question: the section is then named by title through aria-label.
   */
  showHeading?: boolean;
  ref?: Ref<HTMLElement>;
}
