import type { ComponentType } from "react";
import type { ScreenState } from "@/lib/screens";
import { AgentsListDemo } from "./AgentsListDemo";
import { CustomerDetailDemo } from "./CustomerDetailDemo";
import { NotificationsInboxDemo } from "./NotificationsInboxDemo";
import { PlanReviewDemo } from "./PlanReviewDemo";
import { ReviewQueueDemo } from "./ReviewQueueDemo";
import { RunHandoffsDemo } from "./RunHandoffsDemo";
import { SettingsPreferencesDemo } from "./SettingsPreferencesDemo";

/** The live demo each screen's preview frame renders, by docs slug, in a page state. */
export const SCREEN_DEMOS: Record<string, ComponentType<{ state: ScreenState }>> = {
  "agents-list": AgentsListDemo,
  "customer-detail": CustomerDetailDemo,
  "notifications-inbox": NotificationsInboxDemo,
  "plan-review": PlanReviewDemo,
  "review-queue": ReviewQueueDemo,
  "run-handoffs": RunHandoffsDemo,
  "settings-preferences": SettingsPreferencesDemo,
};
