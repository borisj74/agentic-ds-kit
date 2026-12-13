import contract from "../../packages/kit/contracts/screens/agents-list.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const agentsListDoc: ScreenDoc = {
  slug: "agents-list",
  label: "Agents list",
  name: "AgentsListScreen",
  contract: contract as ScreenContract,
  lead: "Every agent in the workspace on one page: status, owner, recent runs and cost, with a drawer per agent.",
  details:
    "Every agent in the workspace on one page: a status filter with counts, search and owner, then each agent's status, owner, last run, success over 7 days and cost this month, with an on/off switch and a row menu. A row opens a detail drawer with its stats, recent runs, a plan that waits and what it may do, linking to Run / Handoffs, Plan review and Agent permissions. Import it once and pass the agents and your callbacks; the alert for an agent that needs you (by default Dunning, with a plan waiting for your OK), the no-match state, cards on phones with their own on/off switch and success rate, loading skeletons and the empty state come with it.",
  usage: `import { AgentsListScreen } from "agentic-ds-kit";

export default function AgentsPage({ agents, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <AgentsListScreen
      agents={agents}                          // { id, name, job, status, owner, lastRun?, successRate?, cost?, recentRuns?, pendingPlan?, permissions?, issue? }[]
      loading={loading}                        // Skeleton rows; the filters stay
      empty={agents?.length === 0}             // No agents yet, with New agent and Templates
      onToggle={(id, on) => setAgentOn(id, on)} // The row Switch, Pause and Resume
      onCreate={(draft) => saveDraft(draft)}  // Create agent: { templateId?, name, job, owner, model?, permissions? }
      onAction={(id, action) => handle(id, action)} // open | runs | permissions | pause | resume | duplicate | delete
      onNavigate={(to, detail) => {
        if (to === "run") router.push(\`/runs/\${detail.runId}\`);           // Run / Handoffs
        else if (to === "plan") router.push(\`/plans/\${detail.planId}\`);   // Plan review
        else if (to === "permissions") router.push(\`/agents/\${detail.agentId}/permissions\`);
        else router.push(\`/\${to}\`);
      }}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
