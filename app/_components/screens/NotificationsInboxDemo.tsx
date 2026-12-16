"use client";

import { useState } from "react";
import { NotificationsInboxScreen, type NotificationsInboxFilter, type NotificationsInboxNotification } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { SAMPLE_NOTIFICATIONS } from "../../../packages/kit/ui/NotificationsInboxScreen/notificationsInbox.sample";
import { DEMO_USER } from "./demoUser";

/** Filtered empty: an inbox with no mentions, so the Mentions filter matches nothing. */
const NO_MENTIONS: NotificationsInboxNotification[] = SAMPLE_NOTIFICATIONS.filter((item) => item.kind !== "mention");

const FILTER: Partial<Record<ScreenState, NotificationsInboxFilter>> = {
  "needs-attention": "needs-you",
  "filtered-empty": "mentions",
};

/** The live Notifications inbox with its sample notifications, in one of its page states. Empty is All caught up; Default opens the first Needs you row on arrival. */
export function NotificationsInboxDemo({ state }: { state: ScreenState }) {
  /* Left out (undefined), the screen opens the first Needs you row on arrival. */
  const [selected, setSelected] = useState<string | null | undefined>(state === "detail-open" ? "n-final-notice" : undefined);
  const [filter, setFilter] = useState<NotificationsInboxFilter>(FILTER[state] ?? "all");
  return (
    <NotificationsInboxScreen
      user={DEMO_USER}
      key={state}
      notifications={state === "filtered-empty" ? NO_MENTIONS : SAMPLE_NOTIFICATIONS}
      selectedId={selected}
      onSelect={setSelected}
      filter={filter}
      onFilterChange={setFilter}
      loading={state === "loading"}
      empty={state === "empty"}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
