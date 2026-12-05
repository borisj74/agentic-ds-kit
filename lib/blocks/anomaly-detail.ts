import contract from "../../packages/kit/contracts/anomalydetail.json";
import type { BlockDoc } from "./types";

export const anomalyDetailDoc: BlockDoc = {
  slug: "anomaly-detail",
  label: "Anomaly detail",
  name: "AnomalyDetail",
  contract,
  lead:
    "One metric anomaly an agent flagged, so a person understands it before anything is fixed. It shows what happened, the likely cause with the agent's confidence, and the evidence and causes ruled out beside them.",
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
