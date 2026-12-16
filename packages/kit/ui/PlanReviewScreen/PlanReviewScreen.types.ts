import type { Ref } from "react";
import type { AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import type { AutonomyStop } from "../AutonomyDial/AutonomyDial.types";
import type { ChangeItem } from "../ChangeSummary/ChangeSummary.types";
import type { PlanReviewApproval, PlanReviewDecision } from "../PlanReview/PlanReview.types";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** The plan as the agent proposed it (the saved version). */
export interface PlanReviewScreenPlan {
  /** The run the plan is for, like "Ship the billing fix": the breadcrumb after Runs and the main's name. */
  title: string;
  /** The page title (h1), best as the question, like "Run this plan to fix INV-1842?". Default "Run this plan?". */
  question?: string;
  /** The AgentPlan card title, like "Round invoice totals once, not per line". */
  planTitle: string;
  /** Who proposed it, like "Planner". */
  agent: string;
  /** What it acts on, like "northwind/billing". */
  target?: string;
  /** The person the plan waits on. */
  owner: { name: string; src?: string };
  /** When it was proposed, shown as given, like "14:02". */
  proposedAt: string;
  /** The agent's estimate for the whole run, shown as given in one "Run, estimated" figure: { time: "~4 min", cost: "~$0.80" }. */
  estimate: { time: string; cost: string };
  /** The saved steps. The screen edits a copy; Edited shows when the copy differs from these. */
  steps: AgentPlanStep[];
  /** Systems and records the plan touches, with counts: ChangeSummary items. */
  changes?: ChangeItem[];
  /** ChangeSummary period line. Default "Expected after the run". */
  changesPeriod?: string;
  /** Starting autonomy stop. Default "risk". */
  autonomy?: string;
  /** AutonomyDial stops. Default the kit's AUTONOMY_STOPS. */
  autonomyOptions?: AutonomyStop[];
  /** Where the review stands. Left out, the screen keeps it: Approve, Request changes and Reject set it. */
  decision?: PlanReviewDecision;
  /** One line in the outcome Alert, like "Sent to Planner · 14:05". */
  decisionNote?: string;
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type PlanReviewScreenWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type PlanReviewScreenUser = SettingsPreferencesUser;

export type PlanReviewScreenDestination = "overview" | "agents" | "runs" | "workflows" | "tools";

export interface PlanReviewScreenProps {
  /** The proposed plan. Sample billing-fix plan when omitted. */
  plan?: PlanReviewScreenPlan;
  /** Starting working copy of the steps, when it differs from plan.steps (a draft kept from before). Default plan.steps. */
  steps?: AgentPlanStep[];
  /** (step) => void. Save step on an edited step, or a new step from Add step. */
  onEditStep?: (step: AgentPlanStep) => void;
  /** (stepId) => void. Remove on a step. */
  onRemoveStep?: (stepId: string) => void;
  /** (stepIds) => void. Move up / Move down: every step id in the new order. */
  onReorder?: (stepIds: string[]) => void;
  /** (autonomy) => void. The AutonomyDial stop for this run. */
  onAutonomyChange?: (autonomy: string) => void;
  /** ({ autonomy, steps }) => void. Approve plan, the page's one solid primary. */
  onApprove?: (approval: PlanReviewApproval) => void;
  /** () => void. Reject. */
  onReject?: () => void;
  /** (note) => void. Request changes, then Send request with the note. */
  onRequestChanges?: (note: string) => void;
  /** App nav brand. Example workspace when omitted. */
  workspace?: PlanReviewScreenWorkspace;
  /** Account row at the foot of the app nav. Example person when omitted. */
  user?: PlanReviewScreenUser;
  /** (destination) => void. App nav rows. */
  onNavigate?: (destination: PlanReviewScreenDestination) => void;
  /** Skeletons for the plan and the side column; the title stays. */
  loading?: boolean;
  /** No plan yet. Also shown when plan.steps is []. */
  empty?: boolean;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
