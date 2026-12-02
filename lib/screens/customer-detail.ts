import contract from "../../packages/kit/contracts/screens/customer-detail.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const customerDetailDoc: ScreenDoc = {
  slug: "customer-detail",
  label: "Customer detail",
  name: "CustomerDetailScreen",
  contract: contract as ScreenContract,
  stateLabels: { empty: "Not found" },
  lead: "One customer on one page: plan, money, health, and every invoice, subscription and agent run.",
  details:
    "One customer on one page: the plan and status beside their name, then MRR, balance due, lifetime value and a health score. Overview, Invoices, Subscriptions, Activity and Agents tabs sit beside an account rail with the owner, tags, the next renewal and quick actions. Email and Run agent sit in the header, with Pause billing, Export and Delete in its menu. Import it once and pass the customer, their invoices, subscriptions, activity and agents, plus your callbacks. The past-due alert, the frozen invoice column, cards on phones, loading skeletons and not found come with it.",
  usage: `import { CustomerDetailScreen } from "agentic-ds-kit";

export default function CustomerPage({ customer, invoices, subscriptions, activity, agents, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <CustomerDetailScreen
      customer={customer}                      // null shows Not found
      invoices={invoices}                      // { id, number, date, at, amount, status, due, dueAt, late? }[]
      subscriptions={subscriptions}            // { id, plan, seats, price, interval, renews, status }[]
      activity={activity}                      // { id, type, title, detail?, actor?, day, when }[]
      agents={agents}                          // { id, name, icon?, status, lastAction? }[]
      loading={loading}                        // Skeletons; the breadcrumb and title stay
      onAction={(action, id) => handle(action, id)} // email | run-agent | pause-billing | export | delete | view-invoice | …
      onNavigate={(to, detail) => {
        if (to === "run") router.push(\`/runs/\${detail.runId}\`);        // Run / Handoffs
        else if (to === "agent") router.push(\`/agents/\${detail.agentId}\`);
        else router.push(\`/\${to}\`);
      }}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
