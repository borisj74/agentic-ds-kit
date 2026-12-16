import contracts from "agentic-ds-kit/contracts/index.json";
import { agentChatWorkspaceDoc } from "./agent-chat-workspace";
import { agentsListDoc } from "./agents-list";
import { billingOpsCommandCenterDoc } from "./billing-ops-command-center";
import { incidentTimelineDoc } from "./incident-timeline";
import { evalCompareDoc } from "./eval-compare";
import { customerDetailDoc } from "./customer-detail";
import { auditLogDoc } from "./audit-log";
import { notificationsInboxDoc } from "./notifications-inbox";
import { planReviewDoc } from "./plan-review";
import { reviewQueueDoc } from "./review-queue";
import { runHandoffsDoc } from "./run-handoffs";
import { settingsPreferencesDoc } from "./settings-preferences";
import { workflowBuilderDoc } from "./workflow-builder";
import type { ScreenDoc } from "./types";

export type { ScreenContract, ScreenDoc, ScreenProp, ScreenState } from "./types";

/**
 * Every screen's docs, deprecated ones included, A–Z by label. A new screen adds its own file here
 * (contract, lead, usage), a demo in app/_components/screens/, and one line in this list and in
 * SCREEN_NAMES (scripts/sync-readme-catalog.mjs). /screens/<slug> pages and screenDoc() read it.
 */
export const ALL_SCREEN_DOCS: ScreenDoc[] = [agentChatWorkspaceDoc, agentsListDoc, auditLogDoc, billingOpsCommandCenterDoc, customerDetailDoc, evalCompareDoc, incidentTimelineDoc, notificationsInboxDoc, planReviewDoc, reviewQueueDoc, runHandoffsDoc, settingsPreferencesDoc, workflowBuilderDoc].sort((a, b) => a.label.localeCompare(b.label, "en"));

const DEPRECATED_SCREEN_IDS = new Set(
  contracts.filter((entry) => "status" in entry && entry.status === "deprecated").map((entry) => entry.id),
);

/** The default screen list (the /screens index, nav, command palette, sitemap): deprecated screens left out. */
export const SCREEN_DOCS: ScreenDoc[] = ALL_SCREEN_DOCS.filter((doc) => !DEPRECATED_SCREEN_IDS.has(doc.contract.id));

export function screenDoc(slug: string): ScreenDoc | undefined {
  return ALL_SCREEN_DOCS.find((doc) => doc.slug === slug);
}

export function isScreenDocSlug(slug: string): boolean {
  return screenDoc(slug) !== undefined;
}
