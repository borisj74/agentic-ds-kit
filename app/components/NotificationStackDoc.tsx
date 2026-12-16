"use client";

import { useState } from "react";
import { NotificationStack, type NotificationItem } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";
import { useDemoPlay } from "./useDemoPlay";

// The caller sorts: items that need a decision come first, under "Needs you", each with one outline sm action
// and a body. Everything else is a single line: no body, no action, tone neutral with its own icon.
const noop = () => {};
const FAILED: NotificationItem = { id: "failed", title: "Payment failed", body: "INV-1842 · Northwind · $2,418.00 declined", createdAt: "09:42", read: false, tone: "danger", group: "Needs you", action: { label: "Retry payment", onClick: noop } };
const DISPUTE: NotificationItem = { id: "dispute", title: "Dispute opened", body: "INV-1810 · Duplicate charge · reply by Dec 4", createdAt: "08:15", read: false, tone: "warning", group: "Needs you", action: { label: "Respond", onClick: noop } };
const MENTION: NotificationItem = { id: "mention", title: "Priya mentioned you", createdAt: "07:58", read: false, tone: "neutral", icon: "MessageCircle", group: "Everything else" };
const PAID: NotificationItem = { id: "paid", title: "Invoice paid", createdAt: "Dec 12", read: true, tone: "neutral", icon: "CircleCheck", group: "Everything else" };
const PAYOUT: NotificationItem = { id: "payout", title: "Payout of $12,480.00 sent", createdAt: "Dec 5", read: true, tone: "neutral", icon: "CircleCheck", group: "Everything else" };

const ITEMS: NotificationItem[] = [FAILED, DISPUTE, MENTION, PAID, PAYOUT];
const READ = ITEMS.map((item) => ({ ...item, read: true }));

// The preview plays live: the dispute lands under Needs you, then Priya's mention under Everything else,
// so the rows below glide down. The first frame renders still.
const PLAY_FRAMES: NotificationItem[][] = [
  [FAILED, PAID, PAYOUT],
  [FAILED, DISPUTE, PAID, PAYOUT],
  [FAILED, DISPUTE, MENTION, PAID, PAYOUT],
];

export function NotificationStackDoc() {
  const [items, setItems] = useState(ITEMS);
  const play = useDemoPlay(PLAY_FRAMES, 1400);
  // Opening an item or Mark all read stops the play-through and shows the reader's own state.
  const markRead = (id: string) => {
    if (play.playing) {
      play.stop();
      setItems(play.frame.map((item) => (item.id === id ? { ...item, read: true } : item)));
      return;
    }
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read: true } : item)));
  };
  const markAll = () => {
    if (play.playing) play.stop();
    setItems((play.playing ? play.frame : items).map((item) => ({ ...item, read: true })));
  };
  const reset = () => {
    play.stop();
    setItems(ITEMS);
  };
  const shown = play.playing ? play.frame : items;
  return (
    <AgentDocFrame
      frame="sm"
      id="notificationstack"
      name="NotificationStack"
      lede="The durable in-app inbox: a bell with the unread count and a 24rem popover list. Below 40rem it opens as a full-height Drawer with the same rows."
      summary="Open the bell, open an item to mark it read, or Mark all read (announced politely). Unread is a filled rail marker plus a New badge, never colour or weight alone. The count chip goes away at zero."
      preview={
        <div className={agentDoc.stack}>
          <NotificationStack items={shown} onItemClick={markRead} onMarkRead={markRead} onMarkAll={markAll} onViewAll={noop} />
          <NotificationStack inline items={shown} onItemClick={markRead} onMarkAll={markAll} onViewAll={noop} />
        </div>
      }
      onReset={reset}
      actions={[{ label: "Replay", icon: "Play", onClick: play.replay }]}
      usage="Use NotificationStack for payments, sign-ins and billing updates people read later. It is built on the kit Popover; inline renders the same panel on a page. Toasts stay for instant feedback, and agent approvals live in AgentInbox."
      code={`<NotificationStack
  items={notifications}
  onItemClick={open}
  onMarkRead={markRead}
  onMarkAll={markAll}
  onViewAll={viewAll}
/>`}
      variants={[
        {
          title: "Open — unread items",
          about: "Unread rows have a filled 12px marker and a New badge; read rows keep the empty 12px slot with no ring, so titles stay in one lane. Each row reads as one button: New. Payment failed. INV-1842 … 09:42.",
          code: `<NotificationStack inline items={notifications} onMarkAll={markAll} onViewAll={viewAll} />`,
          render: <NotificationStack inline items={ITEMS} onItemClick={noop} onMarkAll={noop} onViewAll={noop} />,
        },
        {
          title: "Groups and one row action",
          about: "The caller sorts items that need a decision first and groups them as Needs you and Everything else. Only Needs-you items carry a body and one outline sm action (Retry payment, Respond); the rest are one line. Times show as 09:42 or Dec 12 in mono.",
          code: `const items = [
  { id: "failed", title: "Payment failed", body: "INV-1842 · Northwind · $2,418.00 declined", createdAt: "09:42", read: false,
    tone: "danger", group: "Needs you", action: { label: "Retry payment", onClick: retry } },
  { id: "mention", title: "Priya mentioned you", createdAt: "07:58", read: false, tone: "neutral", icon: "MessageCircle", group: "Everything else" },
  { id: "paid", title: "Invoice paid", createdAt: "Dec 12", read: true, tone: "neutral", icon: "CircleCheck", group: "Everything else" },
];`,
          render: <NotificationStack inline items={ITEMS} onItemClick={noop} onMarkAll={noop} onViewAll={noop} />,
        },
        {
          title: "All read",
          about: "No markers, no New badges, no count; Mark all read is disabled.",
          code: `<NotificationStack inline items={readNotifications} onMarkAll={markAll} onViewAll={viewAll} />`,
          render: <NotificationStack inline items={READ} onItemClick={noop} onMarkAll={noop} onViewAll={noop} />,
        },
        {
          title: "Empty",
          about: "A kit Empty: you're all caught up.",
          code: `<NotificationStack inline items={[]} onMarkAll={markAll} onViewAll={viewAll} />`,
          render: <NotificationStack inline items={[]} onMarkAll={noop} onViewAll={noop} />,
        },
        {
          title: "Loading and error",
          about: "Skeleton rows while loading; a load error with Retry.",
          code: `<NotificationStack inline items={[]} loading />
<NotificationStack inline items={[]} error="Couldn't load notifications." onRetry={retry} />`,
          render: (
            <div className={agentDoc.stack}>
              <NotificationStack inline items={[]} loading onMarkAll={noop} onViewAll={noop} />
              <NotificationStack inline items={[]} error="Couldn’t load notifications." onRetry={noop} onMarkAll={noop} onViewAll={noop} />
            </div>
          ),
        },
        {
          title: "Closed — trigger with unread count",
          about: "The bell is an sm (32) kit Button named \"Notifications, 3 unread\", so it sits on one row with Ask and the avatar. No chip at zero.",
          code: `<NotificationStack items={notifications} />`,
          render: (
            <div className={agentDoc.row}>
              <NotificationStack items={ITEMS} />
              <NotificationStack items={READ} />
            </div>
          ),
        },
      ]}
    />
  );
}
