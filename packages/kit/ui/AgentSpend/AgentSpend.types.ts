import type { ComponentPropsWithoutRef, Ref } from "react";

/** A range option in the header control, like This month. */
export interface AgentSpendRange {
  value: string;
  label: string;
}

/** The stretch of time the block shows, one label per day. */
export interface AgentSpendPeriod {
  /** Short name used in the copy, like "December". */
  name: string;
  /** One axis label per day, like "1 Dec" … "31 Dec". */
  labels: string[];
  /** Index of today in labels. Spent stops here; the forecast starts here. */
  today: number;
  /** Header range control options. Left out, no control. */
  ranges?: AgentSpendRange[];
  /** Checked range value. Default: the first range. */
  range?: string;
}

/** The budget for the period. */
export interface AgentSpendBudget {
  amount: number;
  /** Who set it, read in the Left to spend hint, like "Priya Shah". */
  setBy?: string;
}

/** What has been spent so far. */
export interface AgentSpendSpent {
  amount: number;
  /** Daily average over the same days last period, for the Daily average change. */
  previousAverage?: number;
  /** Words after that change, like "vs same days in Nov". */
  compareLabel?: string;
}

/** Where the period ends at this pace. */
export interface AgentSpendForecast {
  amount: number;
  /** Running total per label from today to the end; leave days before today out (undefined). */
  data: (number | undefined)[];
  /** Label index where the forecast passes the budget. */
  overOn?: number;
}

/** One row of the Where it went ranking. */
export interface AgentSpendSplitRow {
  id: string;
  label: string;
  value: number;
  /** Last period's value: a change Badge where a rise reads danger. */
  previous?: number;
  /** Muted second line after the share, like "3,420 runs". */
  meta?: string;
}

export type AgentSpendSplitBy = "agent" | "project" | "model";

/** Where it went: one ranking per view. A view left out is not offered. */
export type AgentSpendSplit = Partial<Record<AgentSpendSplitBy, AgentSpendSplitRow[]>>;

/** open: nobody has explained it yet. expected: known and fine. checked: someone looked and closed it. */
export type AgentSpendSpikeStatus = "open" | "expected" | "checked";

/** A day an agent spent far more than its usual day. */
export interface AgentSpendSpike {
  id: string;
  /** Day label, as in period.labels, like "4 Dec". Pinned on the chart when it is in the period. */
  day: string;
  agent: string;
  amount: number;
  usual: number;
  /** What happened, in plain words. */
  cause: string;
  status: AgentSpendSpikeStatus;
}

/** `ref`, `className` and other attributes land on the root `<section>`. */
export interface AgentSpendProps extends Omit<ComponentPropsWithoutRef<"section">, "children" | "title"> {
  /** Block heading (h2). Default "Agent spend". */
  title?: string;
  /** One line under the heading, like "Northwind Billing · December so far, day 9 of 31". */
  subtitle?: string;
  period: AgentSpendPeriod;
  /** ISO 4217 code for every amount. Default "USD". */
  currency?: string;
  budget: AgentSpendBudget;
  spent: AgentSpendSpent;
  forecast: AgentSpendForecast;
  /** Running total spent per label, from the first day to today. */
  daily: number[];
  split?: AgentSpendSplit;
  /** Checked split view. Default: the first view in split. */
  splitBy?: AgentSpendSplitBy;
  spikes?: AgentSpendSpike[];
  /** Alert heading. Default says when the budget runs out. */
  alertTitle?: string;
  /** Alert body. */
  alertBody?: string;
  /** Chart headline. Default: "On pace for $X, $Y over the budget", the overage in danger. */
  chartHeadline?: string;
  /** Line under the chart headline. Default sums the pinned spikes. */
  chartSubtitle?: string;
  /** Line under Where it went. Default names the top row and its share. */
  splitSubtitle?: string;
  /** Line under Spikes worth a look. */
  spikesSubtitle?: string;
  /** Quiet line at the foot of the spikes card, like what the month looks like without the spike. */
  spikesFooter?: string;
  /** Adjust budget, the view's one solid primary, in the alert. */
  onAdjustBudget?: () => void;
  /** Opens one spike: its row, and the alert's Open spike. */
  onReviewSpike?: (id: string) => void;
  /** Mark expected, a row action on open spikes. */
  onMarkExpected?: (id: string) => void;
  onSplitChange?: (by: AgentSpendSplitBy) => void;
  onRangeChange?: (value: string) => void;
  ref?: Ref<HTMLElement>;
}
