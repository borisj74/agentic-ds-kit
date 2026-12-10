import contract from "../../packages/kit/contracts/activityfeed.json";
import type { BlockDoc } from "./types";

export const activityFeedDoc: BlockDoc = {
  slug: "activity-feed",
  label: "Activity feed",
  name: "ActivityFeed",
  contract,
  lead: 'What people and agents did across the workspace. The preview is variant="digest": what needs you first, then everyone else folded by person or agent.',
  details:
    'Filter by type or person, open the thing an event happened to and reply to a comment. variant="digest" is a handover since a time you pass; feed (the default) is newest first by day with Load more; variant="history" shows one record\'s events, like an invoice, on a rail with a time column and status chips; variant="agent" shows an agent\'s steps with Undo.',
  // Board C (P9R-0) shows the block 640 wide; the frame adds its --space-6 inset on each side.
  previewWidth: 688,
  examples: [
    {
      id: "feed",
      title: "Feed",
      about: "The default: newest first, grouped by day, with Type and Person filters, Open, Reply and Load more.",
      code: `<ActivityFeed events={events} onOpen={openEvent} onReply={replyTo} onLoadMore={loadNextPage} hasMore={hasMore} loading={loading} />`,
      height: 900,
    },
    {
      id: "history",
      title: "History",
      about: "One record's events on a rail with a time column, the status word and status chips.",
      code: `<ActivityFeed variant="history" title="INV-1842 history" description="5 events · Northwind Ltd · €2,400.00" events={invoiceEvents} statusChips={["Created", "Sent", "Viewed", "Paid", "Refunded"]} />`,
      height: 560,
    },
    {
      id: "agent",
      title: "Agent",
      about:
        "An agent's steps on the rail with Undo while it is open, then Undone or Final. Put it in a Card under the page's header and filters.",
      code: `<ActivityFeed variant="agent" title="Agent activity" events={steps} now={now} />`,
      height: 560,
    },
  ],
  usage: `import { ActivityFeed } from "agentic-ds-kit";

export function Activity({ events, lastSeen }) {
  return (
    <main className="layout-content">
      <ActivityFeed
        variant="digest"
        events={events}             // { id, type, actor: { id, name, kind? }, verb, object, at, detail?, status?, needsYou? }[]
        since={lastSeen}            // "Since Wed 18:00 · 10 events, 2 need you"
        onOpen={(id) => openEvent(id)}
        onReply={(id) => replyTo(id)}  // comment events only
      />
    </main>
  );
}

// One record's history: rail, time column, status word, status chips.
<ActivityFeed
  variant="history"
  title="INV-1842 history"
  description="5 events · Northwind Ltd · €2,400.00"
  events={invoiceEvents}
  statusChips={["Created", "Sent", "Viewed", "Paid", "Refunded"]}
  error={failed ? "Check the connection, then try again." : undefined}
  onRetry={reload}
/>`,
};
