import type { Ref } from "react";
import type { KitIcon } from "../Button/lucideName";
import type { ApprovalCardAction, ApprovalCardFact, ApprovalCardRisk } from "../ApprovalCard/ApprovalCard.types";

/** The date range the KPIs and the chart cover. */
export type BillingOpsRange = "today" | "7d" | "30d";

/** One KPI in the strip: Billed, Collected, Overdue or Failed payments. Money is formatted by you. */
export interface BillingOpsMetric {
  id: string;
  label: string;
  /** Formatted, e.g. "$1.24M". */
  value: string;
  /** Signed change against the last period, e.g. "+8.2%". */
  delta?: string;
  trend?: "up" | "down" | "flat";
  /** Which way is good: up for Billed and Collected, down for Overdue and Failed payments. */
  goodWhen?: "up" | "down";
  /** What the delta compares to or what the value counts, e.g. "42 invoices". */
  hint?: string;
  /** A small trend line under the value, oldest first. Decorative. */
  sparkline?: number[];
}

/** Billed against Collected over the range, cumulative, in US dollars. */
export interface BillingOpsChart {
  labels: string[];
  billed: number[];
  collected: number[];
  /** The chart heading: the finding in one sentence, e.g. "Collected trails billed by $190K". */
  title: string;
}

export type BillingOpsAttentionKind = "failed-run" | "dispute" | "overdue";
export type BillingOpsSeverity = "critical" | "high" | "medium";

/** A step of a payment run, shown in the Drawer as an AgentTrail. */
export interface BillingOpsRunStep {
  id: string;
  label: string;
  status: "done" | "failed" | "pending";
  duration?: string;
  /** The error on a failed step, or a short note. */
  sublabel?: string;
}

/** One row of the queue: a failed payment run, a dispute or a big overdue account. */
export interface BillingOpsAttentionItem {
  id: string;
  kind: BillingOpsAttentionKind;
  severity: BillingOpsSeverity;
  /** The run or the customer, e.g. "Payment run PR-2291" or "Kestrel Freight". */
  title: string;
  /** The reason in words, e.g. "Card processor timed out · 1,204 charges not sent". */
  detail: string;
  /** In US dollars: what the run, dispute or account puts at risk. */
  amount: number;
  /** Short muted text at the row end, e.g. "41 days late" or "2h ago". */
  meta?: string;
  /** Failed runs: the run id, for Open run. */
  runId?: string;
  /** Disputes and overdue accounts: the customer id, for Open customer. */
  customerId?: string;
  /** Label and value rows in the Drawer, e.g. { label: "Oldest invoice", value: "INV-2211 · Oct 20" }. */
  facts?: { label: string; value: string }[];
  /** Failed runs: the run's steps in the Drawer. */
  steps?: BillingOpsRunStep[];
}

export type BillingOpsApprovalStatus = "pending" | "approved" | "denied";

/**
 * One agent action waiting for a person: the agent's fix for a queue row, shown under that row. A failed run's
 * proposal opens as an ApprovalCard in place; the others are one-line strips whose Review opens the ApprovalCard
 * in the Drawer.
 */
export interface BillingOpsApproval {
  id: string;
  /** The queue row (attention id) the action fixes. Left out or not found: a row in a Waiting on you group at the end of the queue. */
  attentionId?: string;
  /** The agent that asks, e.g. "Collections agent". */
  agent: string;
  /** The action as a question, e.g. "Write off $1,840 for Bluebird Cafe?". */
  title: string;
  description?: string;
  risk: ApprovalCardRisk;
  /** Exactly what will run. */
  action: ApprovalCardAction;
  facts?: ApprovalCardFact[];
  /** When it asked, e.g. "12 min ago". */
  requestedAt: string;
  /** Left out: pending. Approved and denied rows leave the rail. */
  status?: BillingOpsApprovalStatus;
}

/** One step an agent took, newest first in the activity feed. */
export interface BillingOpsActivity {
  id: string;
  /** Epoch ms or an ISO string. */
  at: number | string;
  agent: { id: string; name: string; initials?: string };
  /** The step as one sentence, e.g. "Sent a reminder for INV-2211 to Kestrel Freight". */
  sentence: string;
  /** agent · app · task · who allowed it. */
  meta: string;
  reason?: string;
  /** The step can be undone until then (epoch ms or ISO): an Undo button that calls onAction("undo", id). */
  undoUntil?: number | string;
  state?: "undone" | "final";
  note?: string;
}

/** A failed payment run: a danger Alert at the top and its rows first in the queue. */
export interface BillingOpsIncident {
  /** The attention row of the run, opened by View run. */
  runId: string;
  title: string;
  description?: string;
  /** Attention row ids the failure touches. They move into an "Affected by …" group at the top. */
  affectedIds: string[];
}

export type BillingOpsAction =
  | "retry-runs"
  | "retry-run"
  | "send-reminder"
  | "respond-dispute"
  | "new-invoice"
  | "undo";

export type BillingOpsDestination =
  | "overview"
  | "customers"
  | "invoices"
  | "subscriptions"
  | "agents"
  | "run"
  | "customer";

export interface BillingOpsNavigateDetail {
  runId?: string;
  customerId?: string;
}

/** What a row opens in the Drawer. */
export type BillingOpsOpenKind = "attention" | "approval";

export interface BillingOpsWorkspace {
  name: string;
  icon?: KitIcon;
}

export interface BillingOpsUser {
  name: string;
  email?: string;
  src?: string;
}

export interface BillingOpsCommandCenterScreenProps {
  /** The four KPIs for the current range. Sample data for the range when omitted. */
  metrics?: BillingOpsMetric[];
  /** Queue rows. Sample rows when omitted; [] is the all-clear day. */
  attention?: BillingOpsAttentionItem[];
  /** Agent actions waiting for a person, each under its queue row (attentionId). Sample approvals when omitted. */
  approvals?: BillingOpsApproval[];
  /** Agent steps for the activity feed. Sample steps when omitted. */
  activity?: BillingOpsActivity[];
  /** Billed against Collected for the current range. Sample data for the range when omitted. */
  chart?: BillingOpsChart;
  /** A failed payment run. */
  incident?: BillingOpsIncident | null;
  /** Controlled range. Uncontrolled with defaultRange (default 30d). */
  range?: BillingOpsRange;
  defaultRange?: BillingOpsRange;
  onRangeChange?: (range: BillingOpsRange) => void;
  /** A row was opened in the Drawer. */
  onOpen?: (kind: BillingOpsOpenKind, id: string) => void;
  onApprove?: (id: string) => void;
  onDeny?: (id: string) => void;
  onAction?: (action: BillingOpsAction, id?: string) => void;
  onNavigate?: (destination: BillingOpsDestination, detail?: BillingOpsNavigateDetail) => void;
  workspace?: BillingOpsWorkspace;
  user?: BillingOpsUser;
  loading?: boolean;
  /** The data failed to load: kit LoadError in place of the page body. */
  error?: { title: string; reference?: string } | null;
  onRetry?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
