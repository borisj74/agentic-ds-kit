import contract from "../../packages/kit/contracts/screens/notifications-inbox.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const notificationsInboxDoc: ScreenDoc = {
  slug: "notifications-inbox",
  label: "Notifications inbox",
  name: "NotificationsInboxScreen",
  contract: contract as ScreenContract,
  stateLabels: { empty: "All caught up", "needs-attention": "Needs you" },
  lead: "Every notification on one page, grouped by day, and acted on in place.",
  details:
    "Every notification on one page: approvals, failed runs, plans, mentions, failed payments and system notes, grouped by day. The header counts what's unread and what needs you, with Mark all read and a settings button. Filter by Needs you, Mentions, Agents or Billing, search, or show unread only. The open notification sits beside the list and you act on it in place: approve or deny, open the run, review the plan, open the customer or reply. Import it once and pass the notifications and your callbacks. Day groups, row menus, the toasts that say what changed, phones, loading, all caught up and filtered empty come with it.",
  usage: `import { NotificationsInboxScreen } from "agentic-ds-kit";

export default function InboxPage({ notifications, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <NotificationsInboxScreen
      notifications={notifications}            // { id, kind, title, preview, day, time, read?, needsYou?, … }[]
      loading={loading}                        // Skeletons; the title stays
      onAction={(action, id, value) => handle(action, id, value)} // mark-read | archive | approve | reply (value is the text) | …
      onNavigate={(to, detail) => {
        if (to === "run") router.push(\`/runs/\${detail.runId}\`);           // Run / Handoffs
        else if (to === "plan") router.push(\`/plans/\${detail.planId}\`);   // Plan review
        else if (to === "customer") router.push(\`/customers/\${detail.customerId}\`);
        else if (to === "settings") router.push("/settings/notifications");
        else router.push(\`/\${to}\`);
      }}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
