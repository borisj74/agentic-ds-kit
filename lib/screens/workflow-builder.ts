import contract from "../../packages/kit/contracts/screens/workflow-builder.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const workflowBuilderDoc: ScreenDoc = {
  slug: "workflow-builder",
  label: "Workflow builder",
  name: "WorkflowBuilderScreen",
  contract: contract as ScreenContract,
  stateLabels: {
    empty: "New workflow",
    "detail-open": "Step selected",
    "needs-attention": "Needs setup",
    live: "Read-only (Live)",
  },
  lead: "Build one workflow top to bottom: trigger, agents, actions, conditions and approvals.",
  details:
    "One workflow's builder on one page: a trigger, agents, actions, conditions, waits and approvals, top to bottom, as a compact numbered list. Add steps with Add step (the step library opens in a Drawer) or the + between steps, open one with Configure to set it up in the rail, and move it with Move up and Move down or Alt+arrows. A Condition splits into Yes and No paths side by side. Steps that need setup or can't run say so in a Badge with a word, and while any do, the rail shows a setup guide that opens each one. Test run shows the results step by step. Import it once and pass the workflow and your callbacks. Loading, a new workflow, read-only Live workflows and phones come with it.",
  usage: `import { WorkflowBuilderScreen } from "agentic-ds-kit";

export default function WorkflowPage({ workflow, testRun, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <WorkflowBuilderScreen
      workflow={workflow}                      // { id, name, status, savedAt, steps: [...] }
      loading={loading}
      readOnly={workflow.status === "live"}    // Live workflows are view only
      onChange={(next) => saveDraft(next)}     // every add, move, delete and field edit
      onPublish={() => publish(workflow.id)}
      onTestRun={() => startTest(workflow.id)}
      testRun={testRun}                        // { status, runId?, steps: [{ stepId, status, duration?, detail? }] }
      onAction={(action, id) => {
        if (action === "delete") deleteWorkflow(id);
        else if (action === "duplicate") duplicateWorkflow(id);
        else if (action === "version-history") openHistory(id);
      }}
      onNavigate={(to, detail) => {
        if (to === "run") router.push(\`/runs/\${detail.runId}\`);                     // Run / Handoffs
        else if (to === "agent-permissions") router.push(\`/agents/\${detail.agentId}/permissions\`);
        else router.push(\`/\${to}\`);
      }}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
