import contracts from "agentic-ds-kit/contracts/index.json";
import { agentAccessDoc } from "./agent-access";
import { agentOverviewDoc } from "./agent-overview";
import { agentSpendDoc } from "./agent-spend";
import { agentSetupDoc } from "./agent-setup";
import { logoStripDoc } from "./logo-strip";
import { plansDoc } from "./plans";
import { runDetailDoc } from "./run-detail";
import { workBoardDoc } from "./work-board";
import { kpiBoardDoc } from "./kpi-board";
import { usageBillingDoc } from "./usage-billing";
import { activityFeedDoc } from "./activity-feed";
import { planReviewDoc } from "./plan-review";
import { changeReviewDoc } from "./change-review";
import { evalSuiteDoc } from "./eval-suite";
import { failureClustersDoc } from "./failure-clusters";
import { anomalyDetailDoc } from "./anomaly-detail";
import { askDataDoc } from "./ask-data";
import { invoiceAdjustmentDoc } from "./invoice-adjustment";
import type { BlockDoc } from "./types";

export type { BlockContract, BlockDoc } from "./types";

/**
 * Every block's docs, deprecated ones included, A–Z by label. A new block adds its own file here
 * (contract, lead, usage), a demo in app/_components/blocks/, and one line in each list.
 * /blocks/<slug> pages and blockDoc() read this list, so deprecated block pages stay reachable.
 */
export const ALL_BLOCK_DOCS: BlockDoc[] = [agentAccessDoc, agentOverviewDoc, agentSpendDoc, agentSetupDoc, logoStripDoc, plansDoc, runDetailDoc, workBoardDoc, kpiBoardDoc, usageBillingDoc, activityFeedDoc, planReviewDoc, changeReviewDoc, evalSuiteDoc, failureClustersDoc, anomalyDetailDoc, askDataDoc, invoiceAdjustmentDoc].sort((a, b) => a.label.localeCompare(b.label, "en"));

/** Blocks whose contract is deprecated (status in contracts/index.json). */
const DEPRECATED_BLOCK_IDS = new Set(
  contracts.filter((entry) => "status" in entry && entry.status === "deprecated").map((entry) => entry.id),
);

/** The default block list (the /blocks index, nav, command palette, sitemap): deprecated blocks left out. */
export const BLOCK_DOCS: BlockDoc[] = ALL_BLOCK_DOCS.filter((doc) => !DEPRECATED_BLOCK_IDS.has(doc.contract.id));

/**
 * The /blocks overview groups blocks by the job they do, in this order. Docs-only data: contracts
 * keep their own category. Deprecated blocks listed here still show, with a Deprecated badge, until
 * they are removed. Every block in BLOCK_DOCS must sit in exactly one group (lib/playground-nav.test.ts).
 */
export const BLOCK_GROUPS: { label: string; slugs: string[] }[] = [
  { label: "Watch", slugs: ["agent-overview", "activity-feed", "kpi-board", "ask-data", "agent-spend"] },
  { label: "Decide", slugs: ["plan-review", "change-review", "invoice-adjustment"] },
  { label: "Debug", slugs: ["run-detail", "failure-clusters", "anomaly-detail"] },
  { label: "Ship", slugs: ["agent-setup", "agent-access", "eval-suite"] },
  { label: "Business", slugs: ["usage-billing", "plans"] },
  { label: "Productivity", slugs: ["work-board"] },
  { label: "Marketing", slugs: ["logo-strip"] },
];

/** BLOCK_GROUPS with each slug resolved to its docs. */
export function blockGroups(): { label: string; docs: BlockDoc[] }[] {
  return BLOCK_GROUPS.map((group) => ({
    label: group.label,
    docs: group.slugs.map((slug) => blockDoc(slug)).filter((doc): doc is BlockDoc => doc !== undefined),
  }));
}

export function isDeprecatedBlock(doc: BlockDoc): boolean {
  return DEPRECATED_BLOCK_IDS.has(doc.contract.id);
}

/** A block's docs by contract id (e.g. "activityfeed"), deprecated ones included. */
export function blockDocById(id: string): BlockDoc | undefined {
  return ALL_BLOCK_DOCS.find((doc) => doc.contract.id === id);
}

export function blockDoc(slug: string): BlockDoc | undefined {
  return ALL_BLOCK_DOCS.find((doc) => doc.slug === slug);
}
