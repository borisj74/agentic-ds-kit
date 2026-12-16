import contract from "../../packages/kit/contracts/failureclusters.json";
import type { BlockDoc } from "./types";

export const failureClustersDoc: BlockDoc = {
  slug: "failure-clusters",
  label: "Failure clusters",
  name: "FailureClusters",
  contract,
  lead: "Failed runs across every agent, grouped by likely cause so you fix causes, not single runs.",
  details:
    "The list is grouped by what needs a person: Needs a look (Regressed first, then New), Known and Fixed, each row with its error's first line, status and trend. The opened cause reads like a ticket: the cause in a sentence, its facts, the failing call opened to its error, then the chart against the previous period, with the actions last. Recent runs for it sit in a Card under both columns. Arrow keys move through the list.",
  usage: `import { FailureClusters } from "agentic-ds-kit";

export function FailuresPage({ clusters, window }) {
  return (
    <main className="layout-content">
      <FailureClusters
        clusters={clusters}          // { id, title, status, count, agents, trend, previousTrend?, firstSeen, lastSeen, fixedAt?, issue?, sample, runs }[]
        filters={{ time: window }}   // time is a label: pass the clusters for that window
        onFiltersChange={(next) => setWindow(next.time)}
        onMarkKnown={(id) => markKnown(id)}
        onMute={(id) => mute(id, "24h")}
        onOpenIssue={(id) => openIssue(id)}
      />
    </main>
  );
}`,
};
