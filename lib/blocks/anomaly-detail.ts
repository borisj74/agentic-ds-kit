import contract from "../../packages/kit/contracts/anomalydetail.json";
import type { BlockDoc } from "./types";

export const anomalyDetailDoc: BlockDoc = {
  slug: "anomaly-detail",
  label: "Anomaly detail",
  name: "AnomalyDetail",
  contract,
  lead:
    "One metric anomaly an agent flagged, read as a case file before anything is fixed. One plain deadline under the header, a chart that marks the key moments by number, what the agent considered (the likely cause with its confidence and evidence, then the causes ruled out), and the evidence oldest first with the same numbers.",
  usage: `import { AnomalyDetail } from "agentic-ds-kit";

export function AnomalyPage({ anomaly }) {
  return (
    <main className="layout-content">
      <AnomalyDetail
        title={anomaly.title}                // "EU-West usage stopped reaching billing"
        lead={anomaly.lead}                  // "Flagged by Usage watcher at 06:40 on Mon 1 Dec"
        deadline={anomaly.deadline}          // { label: "The first queued events expire Sun 7 Dec at 22:54", note? }
        agent="Usage watcher"
        severity="high"
        chart={anomaly.chart}                // { labels, series, description?, markers?, fillBetween?, gridValues?, legend? }
        impact={anomaly.impact}              // { id, label, value }[], up to four
        cause={anomaly.cause}                // { title, description, confidence, confidenceNote?, source?, evidenceIds? }
        evidence={anomaly.evidence}          // ActivityFeed events, shown oldest first and numbered
        alternatives={anomaly.alternatives}  // { id, label, detail?, verdict }[]
        onReviewFix={() => openFix(anomaly.id)}
        onRejectCause={() => rejectCause(anomaly.id)}
        onCheckAlternative={(id) => checkCause(anomaly.id, id)}
      />
    </main>
  );
}`,
};
