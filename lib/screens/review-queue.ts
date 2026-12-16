import contract from "../../packages/kit/contracts/screens/review-queue.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const reviewQueueDoc: ScreenDoc = {
  slug: "review-queue",
  label: "Review queue",
  name: "ReviewQueueScreen",
  contract: contract as ScreenContract,
  lead: "Check what an agent read from a document before it posts.",
  details:
    "Check what an agent read from a document before it posts: the queue grouped by due with priority and time left, the page with every extracted value highlighted, and the open item's fields with their confidence, the issue and its suggested fix, and Approve & post. Import it once, pass the items, the team and your callbacks; the shortcuts, the people picker, loading skeletons and the empty state come with it.",
  usage: `import { ReviewQueueScreen } from "agentic-ds-kit";

export default function ReviewPage({ items, team, loading }) {
  const [openId, setOpenId] = useState<string>();
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <ReviewQueueScreen
      items={items}                          // { id, title, workflow, reason, priority, timeLeft, due, runId, receivedAt, document, fields, issue?, context? }
      selectedId={openId}
      onSelect={setOpenId}
      people={team}                          // { id, name, open, availability }
      medianHandleTime="1m 42s"
      loading={loading}                      // Skeletons in all three columns
      empty={items?.length === 0}            // Queue is clear
      onApprove={(id, { comment }) => post(id, comment)}
      onReject={(id, { comment }) => sendBack(id, comment)}
      onReassign={(id, personId) => assign(id, personId)}   // "auto" for Auto-assign
      onApproveBulk={(ids) => postAll(ids)}
      onFieldChange={(id, fieldId, value) => saveField(id, fieldId, value)}
      onNavigate={(to) => router.push(\`/\${to}\`)}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
