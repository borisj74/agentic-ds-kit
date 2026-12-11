import contract from "../../packages/kit/contracts/planreview.json";
import type { BlockDoc } from "./types";

export const planReviewDoc: BlockDoc = {
  slug: "plan-review",
  label: "Plan review",
  name: "PlanReview",
  contract,
  lead: "The go / no-go before an agent runs: edit its steps, see what will change, then approve, send back or reject.",
  details:
    "One plan card: how far the agent may go without asking sits in its header, what the plan expects to change in a strip under it, and each step says whether it runs alone or waits for you at that setting. Approve, Request changes and Reject close the card. Approve hands back the steps and the autonomy you chose. ⌘/Ctrl+Enter approves and Escape rejects while focus is in the block.",
  usage: `import { PlanReview } from "agentic-ds-kit";

export function PlanPage({ plan }) {
  const [steps, setSteps] = useState(plan.steps);
  return (
    <main className="layout-content">
      <PlanReview
        title="Run this plan to add rate limiting?"   // the block title is the question
        planTitle={plan.title}
        agent="Backend agent"
        target="acme/api"
        steps={steps}               // AgentPlan steps; edits come back through onStepsChange
        onStepsChange={setSteps}
        changes={plan.changes}      // ChangeSummary items: before → after, delta, sentiment
        onApprove={({ autonomy, steps }) => run(plan.id, { autonomy, steps })}
        onRequestChanges={(note) => sendBack(plan.id, note)}
        onReject={() => reject(plan.id)}
      />
    </main>
  );
}`,
};
