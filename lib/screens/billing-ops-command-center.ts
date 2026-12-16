import contract from "../../packages/kit/contracts/screens/billing-ops-command-center.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const billingOpsCommandCenterDoc: ScreenDoc = {
  slug: "billing-ops-command-center",
  label: "Billing ops command center",
  name: "BillingOpsCommandCenterScreen",
  contract: contract as ScreenContract,
  stateLabels: { empty: "All clear" },
  lead: "The morning page for a billing ops lead: what is at risk today, what agents are doing about it, and what needs a person.",
  details:
    "A Today / 7d / 30d range and one primary action sit in the header, then four equal KPIs: Overdue, Billed, Collected and Failed payments. One queue lists failed payment runs, disputes and big overdue accounts with a severity in words and group totals, filtered All or Agent ready. Each agent proposal sits under its row: a failed run's ApprovalCard opens in place, the others are one-line strips with Review. Beside the queue, the Billed against Collected chart shows the gap, and Agent activity shows what the agents did. A row opens a Drawer with the run, the account or the approval and the next step. Import it once and pass your data and callbacks. The incident alert, all clear, loading and error states come with it.",
  usage: `import { BillingOpsCommandCenterScreen } from "agentic-ds-kit";

export default function BillingOpsPage({ data, range, setRange, loading, error }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <BillingOpsCommandCenterScreen
      metrics={data.metrics}                   // Billed, Collected, Overdue, Failed payments for the range
      attention={data.attention}               // failed runs, disputes, overdue accounts; [] is all clear
      approvals={data.approvals}               // agent fixes waiting for a person; attentionId puts each under its queue row
      activity={data.activity}                 // agent steps, newest first
      chart={data.chart}                       // { labels, billed, collected, title }
      incident={data.incident}                 // a failed payment run: danger Alert and Affected rows
      range={range}
      onRangeChange={setRange}                 // today | 7d | 30d
      onApprove={(id) => approve(id)}
      onDeny={(id) => deny(id)}
      onAction={(action, id) => handle(action, id)} // retry-runs | retry-run | send-reminder | respond-dispute | new-invoice | undo
      onNavigate={(to, detail) => {
        if (to === "run") router.push(\`/runs/\${detail.runId}\`);
        else if (to === "customer") router.push(\`/customers/\${detail.customerId}\`);
        else router.push(\`/\${to}\`);
      }}
      loading={loading}
      error={error}                            // { title, reference? }: LoadError with Try again
      onRetry={refetch}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
