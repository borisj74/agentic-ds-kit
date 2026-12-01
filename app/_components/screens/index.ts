import type { ComponentType } from "react";
import type { ScreenState } from "@/lib/screens";
import { AgentChatWorkspaceDemo } from "./AgentChatWorkspaceDemo";
import { AgentsListDemo } from "./AgentsListDemo";
import { BillingOpsCommandCenterDemo } from "./BillingOpsCommandCenterDemo";
import { IncidentTimelineDemo } from "./IncidentTimelineDemo";
import { EvalCompareDemo } from "./EvalCompareDemo";
import { CustomerDetailDemo } from "./CustomerDetailDemo";
import { AuditLogDemo } from "./AuditLogDemo";
import { NotificationsInboxDemo } from "./NotificationsInboxDemo";
import { PlanReviewDemo } from "./PlanReviewDemo";
import { ReviewQueueDemo } from "./ReviewQueueDemo";
import { RunHandoffsDemo } from "./RunHandoffsDemo";
import { SettingsPreferencesDemo } from "./SettingsPreferencesDemo";
import { WorkflowBuilderDemo } from "./WorkflowBuilderDemo";

/** The live demo each screen's preview frame renders, by docs slug, in a page state. */
export const SCREEN_DEMOS: Record<string, ComponentType<{ state: ScreenState }>> = {
  "agent-chat-workspace": AgentChatWorkspaceDemo,
  "agents-list": AgentsListDemo,
  "billing-ops-command-center": BillingOpsCommandCenterDemo,
  "incident-timeline": IncidentTimelineDemo,
  "eval-compare": EvalCompareDemo,
  "customer-detail": CustomerDetailDemo,
  "audit-log": AuditLogDemo,
  "notifications-inbox": NotificationsInboxDemo,
  "plan-review": PlanReviewDemo,
  "review-queue": ReviewQueueDemo,
  "run-handoffs": RunHandoffsDemo,
  "settings-preferences": SettingsPreferencesDemo,
  "workflow-builder": WorkflowBuilderDemo,
};
