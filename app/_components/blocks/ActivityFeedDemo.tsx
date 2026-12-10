"use client";

import { useEffect, useRef, useState } from "react";
import { ActivityFeed, Card, type ActivityEvent } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import {
  ACTIVITY_NOW,
  ACTIVITY_PAGES,
  ACTIVITY_TIME_ZONE,
  AGENT_STEPS,
  DIGEST_EVENTS,
  DIGEST_SINCE,
  INVOICE_HISTORY,
  INVOICE_STATUS_CHIPS,
  LIVE_EVENTS,
} from "@/lib/blocks/activity-feed.sample";
import { DemoActions } from "../../components/DemoActions";

const LOAD_MS = 900;
const PLAY_MS = 1400;

/**
 * ActivityFeed for the block page. The main preview is variant="digest" as on Paper board C
 * (P9R-0): the two events that need someone in their own card, the rest folded by person or agent,
 * since Wed 18:00. It opens still, like the board. Play brings in three newer events, one at a
 * time, so each rises in once; Replay starts again from the board. Open and Reply are announced in
 * the status line.
 *
 * `example` renders one of the variant examples lower on the page instead: "feed" (Load more waits
 * a moment with Skeleton rows, then appends the next page), "history" (one invoice's events with
 * status chips) or "agent" (an agent's steps with Undo, Undone and Final).
 */
export function ActivityFeedDemo({ example }: { example?: string }) {
  const [status, setStatus] = useState("");
  const announce = {
    onOpen: (id: string) => setStatus(`Opened ${find(id)?.object ?? id}`),
    onReply: (id: string) => setStatus(`Replying to ${find(id)?.actor.name ?? id}`),
  };
  const all = [...LIVE_EVENTS, ...ACTIVITY_PAGES.flat()];
  const find = (id: string) => all.find((event) => event.id === id);

  let body;
  if (example === "feed") body = <FeedExample {...announce} />;
  else if (example === "history")
    body = (
      <ActivityFeed
        variant="history"
        title="INV-1842 history"
        description="5 events · Northwind Ltd · €2,400.00"
        events={INVOICE_HISTORY}
        statusChips={INVOICE_STATUS_CHIPS}
        now={ACTIVITY_NOW}
        timeZone={ACTIVITY_TIME_ZONE}
      />
    );
  else if (example === "agent")
    // agent has no frame of its own: it goes in a Card under the page's header and filters.
    body = (
      <Card title="Agent activity" description="Collections agent · today">
        <ActivityFeed
          variant="agent"
          title="Agent activity"
          events={AGENT_STEPS}
          now={ACTIVITY_NOW}
          timeZone={ACTIVITY_TIME_ZONE}
        />
      </Card>
    );
  else body = <DigestPreview {...announce} />;

  return (
    <>
      {body}
      <p role="status" className={styles.srOnly}>
        {status}
      </p>
    </>
  );
}

interface Announce {
  onOpen: (id: string) => void;
  onReply: (id: string) => void;
}

/** The board: digest since Wed 18:00. Play adds the live events one by one; Replay starts over. */
function DigestPreview(announce: Announce) {
  const [run, setRun] = useState(0);
  const [live, setLive] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return undefined;
    const id = window.setInterval(() => {
      setLive((count) => {
        const next = Math.min(LIVE_EVENTS.length, count + 1);
        if (next >= LIVE_EVENTS.length) setPlaying(false);
        return next;
      });
    }, PLAY_MS);
    return () => window.clearInterval(id);
  }, [playing, run]);

  // Under reduced motion the events land at once, still.
  function play(from: number) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setLive(LIVE_EVENTS.length);
    else setPlaying(from < LIVE_EVENTS.length);
  }

  const events: ActivityEvent[] = [...LIVE_EVENTS.slice(0, live), ...DIGEST_EVENTS];
  return (
    <>
      <ActivityFeed
        key={run}
        variant="digest"
        events={events}
        since={DIGEST_SINCE}
        now={ACTIVITY_NOW}
        timeZone={ACTIVITY_TIME_ZONE}
        {...announce}
      />
      <DemoActions
        actions={[
          { label: "Play", icon: "Play", onClick: () => play(live) },
          {
            label: "Replay",
            icon: "RotateCcw",
            onClick: () => {
              setLive(0);
              setRun((n) => n + 1);
              play(0);
            },
          },
        ]}
      />
    </>
  );
}

/** variant="feed" with the sample workspace and Load more. */
function FeedExample(announce: Announce) {
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ActivityFeed
      events={ACTIVITY_PAGES.slice(0, pages).flat()}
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
      {...announce}
    />
  );
}
