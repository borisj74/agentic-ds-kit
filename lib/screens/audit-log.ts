import contract from "../../packages/kit/contracts/screens/audit-log.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const auditLogDoc: ScreenDoc = {
  slug: "audit-log",
  label: "Audit log",
  name: "AuditLogScreen",
  contract: contract as ScreenContract,
  stateLabels: { empty: "No events yet" },
  lead: "Every action by people and agents in the workspace, filterable, with before and after for each change.",
  details:
    "Every action by people and agents in the workspace on one page: sign-ins, changes, deletes, approvals, permission changes and agent runs. Pick a date range, export a CSV, and filter by People, Agents or System, by actor, action type or resource, or search. Each row says when, who (and who an agent acted for), what in a Badge with a word, and which record, with a link to it. Events group by day. Open one in place, under its row, for what changed as Before and After, the request and the linked run. Import it once and pass the events and your callbacks. The frozen time column, day headers, row menus, Load more, the toasts, phones, loading, empty and filtered empty come with it.",
  usage: `import { AuditLogScreen } from "agentic-ds-kit";

export default function AuditLogPage({ events, hasMore, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <AuditLogScreen
      events={events}                          // { id, at, day?, when?, actor, action, resource?, summary, source, changes?, … }[]
      loading={loading}                        // Skeleton rows; the title stays
      range={range}
      onRangeChange={(next) => fetchEvents(next)}
      onExport={() => downloadCsv(filters)}
      hasMore={hasMore}
      onLoadMore={() => fetchNextPage()}
      onNavigate={(to, detail) => {
        if (to === "customer") router.push(\`/customers/\${detail.customerId}\`);  // an invoice opens its customer
        else if (to === "plan") router.push(\`/plans/\${detail.planId}\`);        // Plan review
        else if (to === "run") router.push(\`/runs/\${detail.runId}\`);           // Run / Handoffs
        else if (to === "agent") router.push(\`/agents/\${detail.agentId}\`);
        else router.push(\`/\${to}\`);
      }}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
