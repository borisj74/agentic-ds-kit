"use client";

import { useEffect, useRef, useState } from "react";
import { ActivityFeed, Button, type ActivityEvent } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import {
  ACTIVITY_NOW,
  ACTIVITY_PAGES,
  ACTIVITY_TIME_ZONE,
  DIGEST_EVENTS,
  DIGEST_SINCE,
  INVOICE_HISTORY,
  INVOICE_STATUS_CHIPS,
  LIVE_EVENTS,
} from "@/lib/blocks/activity-feed.sample";

const LOAD_MS = 900;

/**
 * ActivityFeed variant="digest" first: the two events that need someone in their own card, the rest
 * folded by person or agent, since Wed 18:00. Add a live event brings in a newer event, which rises
 * in once (the first load stays still). Then the feed with the sample workspace. Load more waits a moment (Skeleton rows), then appends
 * the next page; the block announces what came in. Open and Reply are announced here. Below it,
 * variant="history" shows one invoice's events with status chips.
 */
export function ActivityFeedDemo() {
  const [pages, setPages] = useState(1);
  const [live, setLive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const events: ActivityEvent[] = ACTIVITY_PAGES.slice(0, pages).flat();
  const digest: ActivityEvent[] = [...LIVE_EVENTS.slice(0, live), ...DIGEST_EVENTS];
  const find = (id: string) => [...digest, ...events].find((event) => event.id === id);

  return (
    <>
      <div>
        <Button
          size="sm"
          appearance="outline"
          mode="neutral"
          disabled={live >= LIVE_EVENTS.length}
          onClick={() => setLive((count) => Math.min(LIVE_EVENTS.length, count + 1))}
        >
          Add a live event
        </Button>
      </div>
      <ActivityFeed
        variant="digest"
        events={digest}
        since={DIGEST_SINCE}
        now={ACTIVITY_NOW}
        timeZone={ACTIVITY_TIME_ZONE}
        onOpen={(id) => setStatus(`Opened ${find(id)?.object ?? id}`)}
        onReply={(id) => setStatus(`Replying to ${find(id)?.actor.name ?? id}`)}
      />
      <ActivityFeed
        events={events}
        now={ACTIVITY_NOW}
        timeZone={ACTIVITY_TIME_ZONE}
        hasMore={pages < ACTIVITY_PAGES.length}
        loading={loading}
        onLoadMore={() => {
          setLoading(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            setPages((count) => Math.min(ACTIVITY_PAGES.length, count + 1));
            setLoading(false);
          }, LOAD_MS);
        }}
        onOpen={(id) => setStatus(`Opened ${find(id)?.object ?? id}`)}
        onReply={(id) => setStatus(`Replying to ${find(id)?.actor.name ?? id}`)}
      />
      <ActivityFeed
        variant="history"
        title="INV-1842 history"
        description="5 events · Northwind Ltd · €2,400.00"
        events={INVOICE_HISTORY}
        statusChips={INVOICE_STATUS_CHIPS}
        now={ACTIVITY_NOW}
        timeZone={ACTIVITY_TIME_ZONE}
      />
      <p role="status" className={styles.srOnly}>
        {status}
      </p>
    </>
  );
}
