import contract from "../../packages/kit/contracts/screens/plan-review.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const planReviewDoc: ScreenDoc = {
  slug: "plan-review",
  label: "Plan review",
  name: "PlanReviewScreen",
  contract: contract as ScreenContract,
  lead: "Approve an agent's plan before it runs, step by step, as a whole page.",
  details:
    "Approve an agent's plan before it runs, as a whole page: the steps with their risk and why, edit, remove and move up or down by keyboard, what the plan changes with its estimated time and cost, the autonomy for this run, and Reject, Request changes and Approve plan pinned at the bottom. Import it once, pass the plan and your callbacks; the High risk and Edited alerts, the sent state, loading skeletons and the empty state come with it.",
  usage: `import { PlanReviewScreen } from "agentic-ds-kit";

export default function PlanPage({ plan, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <PlanReviewScreen
      plan={plan}                            // { title, question?, planTitle, agent, target?, owner, proposedAt, estimate: { time, cost }, steps, changes? }
      loading={loading}                      // Skeletons for the plan and the side column
      empty={plan?.steps.length === 0}       // No plan yet
      onEditStep={(step) => saveStep(step)}  // Save step, or a new step from Add step
      onRemoveStep={(id) => removeStep(id)}
      onReorder={(ids) => saveOrder(ids)}    // Move up / Move down: every id in the new order
      onAutonomyChange={(stop) => setAutonomy(stop)}
      onApprove={({ autonomy, steps }) => run(autonomy, steps)}
      onRequestChanges={(note) => sendBack(note)}
      onReject={() => reject()}
      onNavigate={(to) => router.push(\`/\${to}\`)}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
