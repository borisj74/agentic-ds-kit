import contract from "../../packages/kit/contracts/screens/run-handoffs.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const runHandoffsDoc: ScreenDoc = {
  slug: "run-handoffs",
  label: "Run / Handoffs",
  name: "RunHandoffsScreen",
  contract: contract as ScreenContract,
  lead: "One multi-agent run as a whole page: a lane per agent, the handoffs between them, and the approval that needs you.",
  details:
    "One multi-agent run as a whole page: a lane per agent with task cards linked by their handoffs, an approval gate before deploy, and every handoff in a table with Approve on the one that needs you. Import it once, pass the run, its agents and handoffs, and your callbacks; the lanes' popovers, Stop run, loading skeletons and the empty state come with it.",
  usage: `import { RunHandoffsScreen } from "agentic-ds-kit";

export default function RunPage({ run, agents, handoffs, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <RunHandoffsScreen
      run={run}                          // { title, status, tasks: [{ id, agentId, title, kind?, status, next? }] }
      agents={agents}                    // one lane each: { id, name, role?, icon?, person? }
      handoffs={handoffs}                // newest first: { id, from, to, what, state, at, taskIds? }
      loading={loading}                  // Skeleton lanes and rows
      empty={handoffs?.length === 0}
      onApprove={(handoffId) => approve(handoffId)}
      onReject={(handoffId) => reject(handoffId)}
      onStop={() => stopRun(run.id)}     // after the AlertDialog
      onSelectTask={(taskId) => setOpenTask(taskId)}
      onNavigate={(to) => router.push(\`/\${to}\`)}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
