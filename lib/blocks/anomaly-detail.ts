import contract from "../../packages/kit/contracts/anomalydetail.json";
import type { BlockDoc } from "./types";

export const anomalyDetailDoc: BlockDoc = {
  slug: "anomaly-detail",
  label: "Anomaly detail",
  name: "AnomalyDetail",
  contract,
  lead:
    "One metric anomaly an agent flagged, so a person understands it before anything is fixed. What happened leads, as a chart with the impact in figures; the likely cause follows with the agent's confidence in words. Beside them sit the evidence in time order and the causes the agent checked and ruled out. Review fix hands off to the fix itself, in PlanReview or ApprovalCard.",
  usage: `import { AnomalyDetail } from "agentic-ds-kit";

export function AnomalyPage({ anomaly }) {
  return (
    <main className="layout-content">
      <AnomalyDetail
        title={anomaly.title}                // "EU-West usage stopped reaching billing"
        lead={anomaly.lead}                  // "Flagged by Usage watcher at 06:40 · 38 accounts"
        agent="Usage watcher"
        severity="high"
        chart={anomaly.chart}                // { labels, series, description?, tooltipNote? }
        impact={anomaly.impact}              // { id, label, value }[], up to four
        cause={anomaly.cause}                // { title, description, confidence, confidenceNote?, source? }
        evidence={anomaly.evidence}          // ActivityFeed events
        alternatives={anomaly.alternatives}  // { id, label, detail?, verdict }[]
        onReviewFix={() => openFix(anomaly.id)}
        onRejectCause={() => rejectCause(anomaly.id)}
      />
    </main>
  );
}`,
};
