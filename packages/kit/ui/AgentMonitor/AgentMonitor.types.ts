import type { ComponentPropsWithoutRef, Ref } from "react";
import type { ApprovalCardAction, ApprovalCardRisk } from "../ApprovalCard/ApprovalCard.types";
import type { KitIcon } from "../Button/lucideName";

export type AgentMonitorStatus = "idle" | "running" | "waiting" | "paused" | "done" | "failed";
export type AgentMonitorStepStatus = "done" | "running" | "waiting" | "failed";

export interface AgentMonitorStep {
  id: string;
  /** Tool name, e.g. "read_file". Shown in mono in the detail panel. */
  tool: string;
  status: AgentMonitorStepStatus;
  /** Lucide icon for the strip. Default derived from the tool name. */
  icon?: KitIcon;
  /** What it acted on, e.g. "src/billing/invoice.ts · 142 lines". */
  target?: string;
  duration?: string;
  tokens?: string;
  cost?: string;
  /** When it started in the run, e.g. "0:21". */
  started?: string;
  /**
   * @deprecated Ignored: every step in the strip has the same width (Boris, 2026-11-12). Kept so
   * existing data still type-checks; the step's time shows in its label and detail.
   */
  weight?: number;
}

export interface AgentMonitorPendingAction {
  title: string;
  description?: string;
  risk?: ApprovalCardRisk;
  action: ApprovalCardAction;
  /** Seconds the agent has waited so far; shown as "waiting m:ss" in the approval row. */
  waitingSec?: number;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AgentMonitorOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AgentMonitorProps extends Omit<ComponentPropsWithoutRef<"section">, AgentMonitorOwnedKeys> {
  /** Agent or task name, e.g. "Refactor billing service". */
  name: string;
  /** Line under the name, e.g. "claude-code · acme-demo". */
  meta?: string;
  status?: AgentMonitorStatus;
  /** Headline over the clock, e.g. "Editing src/billing/invoice.ts" or "All 6 steps done · tests green". */
  headline?: string;
  /** Small note on the headline row, e.g. "step 6". */
  headlineNote?: string;
  /** Run clock, e.g. "02:14". */
  elapsed?: string;
  /** Cost so far, e.g. "$0.42". */
  cost?: string;
  steps?: AgentMonitorStep[];
  /** Axis under the strip, e.g. ["0:00", "1:00", "2:14"]. */
  axis?: string[];
  selectedStepId?: string | null;
  onSelectStep?: (id: string | null) => void;
  /** Waiting: the exact action the agent wants to take. Renders a kit ApprovalCard. */
  pendingAction?: AgentMonitorPendingAction;
  onApprove?: () => void;
  onDeny?: () => void;
  /** Failed: why, e.g. "3 tests failed in invoice.test.ts · exit code 1". */
  error?: string;
  collapsed?: boolean;
  /**
   * Header only: name over meta, the clock, "cost so far" and the status, with the run actions
   * (Pause / Stop run, Cancel run / Resume) on a row below. No headline, strip, detail panel or
   * pendingAction. Wins over collapsed. Default false. RunDetail calls="inline" uses it.
   */
  headerOnly?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onStart?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
  /**
   * Running: Stop run (sm, outline, danger) beside Pause. A kit AlertDialog confirms it once;
   * confirming calls onStop. A stopped run can't resume.
   */
  onStop?: () => void;
  onRetry?: () => void;
  onViewDiff?: () => void;
  onOpenTrail?: () => void;
  loading?: boolean;
  ref?: Ref<HTMLElement>;
}
