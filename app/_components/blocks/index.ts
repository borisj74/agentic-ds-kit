import type { ComponentType } from "react";
import { AgentAccessDemo } from "./AgentAccessDemo";
import { AgentOverviewDemo } from "./AgentOverviewDemo";
import { AgentSpendDemo } from "./AgentSpendDemo";
import { AgentSetupDemo } from "./AgentSetupDemo";
import { LogoStripDemo } from "./LogoStripDemo";
import { PlansDemo } from "./PlansDemo";
import { RunDetailDemo } from "./RunDetailDemo";
import { WorkBoardDemo } from "./WorkBoardDemo";
import { KpiBoardDemo } from "./KpiBoardDemo";
import { UsageBillingDemo } from "./UsageBillingDemo";
import { ActivityFeedDemo } from "./ActivityFeedDemo";
import { PlanReviewDemo } from "./PlanReviewDemo";
import { ChangeReviewDemo } from "./ChangeReviewDemo";
import { EvalSuiteDemo } from "./EvalSuiteDemo";
import { FailureClustersDemo } from "./FailureClustersDemo";
import { AnomalyDetailDemo } from "./AnomalyDetailDemo";
import { AskDataDemo } from "./AskDataDemo";
import { InvoiceAdjustmentDemo } from "./InvoiceAdjustmentDemo";

/** The live demo each block's preview frame renders, by docs slug. `example` picks a variant example. */
export const BLOCK_DEMOS: Record<string, ComponentType<{ example?: string }>> = {
  "agent-access": AgentAccessDemo,
  "agent-overview": AgentOverviewDemo,
  "agent-spend": AgentSpendDemo,
  "agent-setup": AgentSetupDemo,
  "logo-strip": LogoStripDemo,
  plans: PlansDemo,
  "run-detail": RunDetailDemo,
  "work-board": WorkBoardDemo,
  "kpi-board": KpiBoardDemo,
  "usage-billing": UsageBillingDemo,
  "activity-feed": ActivityFeedDemo,
  "plan-review": PlanReviewDemo,
  "change-review": ChangeReviewDemo,
  "eval-suite": EvalSuiteDemo,
  "failure-clusters": FailureClustersDemo,
  "anomaly-detail": AnomalyDetailDemo,
  "ask-data": AskDataDemo,
  "invoice-adjustment": InvoiceAdjustmentDemo,
};
