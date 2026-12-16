import contract from "../../packages/kit/contracts/agentoverview.json";
import type { BlockDoc } from "./types";

export const agentOverviewDoc: BlockDoc = {
  slug: "agent-overview",
  label: "Agent overview",
  name: "AgentOverview",
  contract,
  lead: "The first screen of an agent workspace: what needs you, what failed and its next step, and what changed since your last visit.",
  details:
    "The oldest request that needs you comes first. Then Triage: failed agents with their reason, Review and a labelled Retry, one quiet line for the rest, and every agent one click away. The Since rail lists the latest events since your last visit and counts the earlier ones. Timeline shows the same agents on one time axis on wide screens. It replaces AgentFleet and AgentLanes.",
  usage: `import { AgentOverview } from "agentic-ds-kit";

export function Home({ agents, events, lastVisit }) {
  return (
    <main className="layout-content">
      <AgentOverview
        agents={agents}          // { id, name, status?, now?, cost?, subAgents?, retryLabel? }[]
        events={events}          // AgentLanes tasks, plus action? and risk? for approvals
        since={lastVisit}        // epoch ms
        defaultView="list"       // or view + onViewChange; "timeline" on wide screens
        onApprove={(id) => approve(id)}
        onReject={(id) => deny(id)}
        onRetry={(eventId) => retry(eventId)}   // shown for agents with retryLabel
        onReview={(agentId) => openRun(agentId)}
        onAsk={(agentId) => ask(agentId)}
        onNewTask={() => openTaskBrief()}
      />
    </main>
  );
}`,
};
