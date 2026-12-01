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

/** What a screen demo gets while its story plays: hold it (out of view, tab hidden), and hear when it ends. */
export interface ScreenDemoLive {
  paused: boolean;
  onEnd: () => void;
}

/** The live demo each screen's preview frame renders, by docs slug, in a page state; `live` plays its story where it has one. */
export const SCREEN_DEMOS: Record<string, ComponentType<{ state: ScreenState; live?: ScreenDemoLive }>> = {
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

/** Screens whose demo plays a story (the screen's `simulate="live"`): their state switch leads with Live, the default. */
export const SCREEN_STORIES: ReadonlySet<string> = new Set(["agent-chat-workspace", "eval-compare", "incident-timeline"]);
