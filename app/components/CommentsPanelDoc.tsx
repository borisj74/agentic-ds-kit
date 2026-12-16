"use client";

import { useState } from "react";
import { CommentThread, CommentsPanel, type CommentsSort, type CommentThreadSummary } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";
import styles from "./ComponentDoc.module.css";
import { DemoActions } from "./DemoActions";
import { DANIEL, MEMBERS, THREAD, THREADS } from "./saasDemoData";
import { useDemoPlay } from "./useDemoPlay";

const noop = () => {};
/** Every demo at the Drawer's md width (384), the width the panel opens at. */
const W = styles.frameDrawerMd;

const ME = { id: "ana", name: "Ana Kim", initials: "AK" };
const PAUL = { id: "paul", name: "Paul Nguyen", initials: "PN" };
const PEOPLE = [...MEMBERS, ME];

/** A page comment as a thread: pinned to the invoice, written by you, newest. */
function pageThread(id: string, body: string): CommentThreadSummary {
  return { id, anchor: "Invoice", title: "Page note", context: "INV-1842", preview: body, count: 1, updatedAt: "Nov 20, 11:04", lastAuthor: ME, participants: [ME] };
}

const ARRIVING: CommentThreadSummary = {
  id: "t4",
  anchor: "Line 3",
  title: "Seat count",
  context: "INV-1842",
  preview: "Northwind added 4 seats on Nov 18. Prorate them?",
  count: 2,
  updatedAt: "Nov 20, 11:02",
  lastAuthor: PAUL,
  participants: [DANIEL, PAUL],
};

// The preview plays two live changes: a comment arrives from Paul, then you type a page comment and post
// it. Only those rows move; the first load stays still. Touching the panel stops the play and hands it over.
type Frame = { threads: CommentThreadSummary[]; draft: string };
const NOTE = "Sending the corrected invoice today.";
const PLAY_FRAMES: Frame[] = [
  { threads: THREADS, draft: "" },
  { threads: [ARRIVING, ...THREADS], draft: "" },
  { threads: [ARRIVING, ...THREADS], draft: NOTE },
  { threads: [pageThread("t5", NOTE), ARRIVING, ...THREADS], draft: "" },
];

/** Threads are kept newest first; the page sorts, the panel shows them in the order passed. */
function sorted(threads: CommentThreadSummary[], sort: CommentsSort) {
  if (sort === "oldest") return [...threads].reverse();
  if (sort === "document") {
    const rank = (thread: CommentThreadSummary) => (thread.anchor?.startsWith("Line ") ? Number(thread.anchor.slice(5)) : 0);
    return [...threads].sort((a, b) => rank(a) - rank(b));
  }
  return threads;
}

export function CommentsPanelDoc() {
  const play = useDemoPlay(PLAY_FRAMES, 1400);
  const [threads, setThreads] = useState<CommentThreadSummary[]>(THREADS);
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [sort, setSort] = useState<CommentsSort>("newest");
  const [reply, setReply] = useState("");
  // Replay remounts the panel so the rows play in again; taking over from the play does not.
  const [replays, setReplays] = useState(0);

  /** The first touch takes over from the play, starting from the frame on screen. */
  function takeOver() {
    if (!play.playing) return;
    setThreads(play.frame.threads);
    setDraft(play.frame.draft);
    play.stop();
  }

  function replay() {
    setThreads(THREADS);
    setDraft("");
    setSelected(null);
    setSort("newest");
    setReplays((n) => n + 1);
    play.replay();
  }

  const shown = play.playing ? play.frame.threads : threads;
  const pageComposer = (
    <CommentThread
      comments={[]}
      emptyTitle=""
      label="Page comment"
      placeholder="Comment or @mention"
      currentUserId={ME.id}
      members={PEOPLE}
      value={play.playing ? play.frame.draft : draft}
      onValueChange={(next) => {
        takeOver();
        setDraft(next);
      }}
      onSubmit={() => {
        takeOver();
        const body = draft.trim();
        if (!body) return;
        setThreads((current) => [pageThread(`p${current.length + 1}`, body), ...current]);
        setDraft("");
      }}
    />
  );

  return (
    <AgentDocFrame
      id="commentspanel"
      name="CommentsPanel"
      lede="A side panel hosting a page's comment threads."
      summary="A comment arrives, then one gets posted; Replay runs it again. Each row says who wrote last, where (in mono) and what. Sort sits beside the filter. Open a thread, Resolve it, or go back to All threads."
      preview={
        <div className={agentDoc.stack}>
          <CommentsPanel
            key={replays}
            inline
            className={W}
            threads={sorted(shown, sort)}
            open
            onOpenChange={noop}
            selectedId={selected}
            onSelect={(id) => {
              takeOver();
              setSelected(id);
            }}
            onResolve={(id) => {
              setThreads((current) => current.map((t) => (t.id === id ? { ...t, resolved: true } : t)));
              setSelected(null);
            }}
            sort={sort}
            onSortChange={(next) => {
              takeOver();
              setSort(next);
            }}
            composer={pageComposer}
          >
            <CommentThread comments={THREAD} value={reply} onValueChange={setReply} onSubmit={() => setReply("")} onReply={noop} members={MEMBERS} />
          </CommentsPanel>
          <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: replay }]} />
        </div>
      }
      usage={"CommentsPanel lists threads with an Open / Resolved / All filter and hosts the selected thread: pass a CommentThread (without a title) as children. Give threads lastAuthor, participants and anchor to lead each row with people. Pass sort and onSortChange for the sort menu, and sort the threads yourself. For a page comment, pass a CommentThread with no comments and emptyTitle=\"\" as composer. It opens in a kit Drawer (md, 384) from its trigger; inline renders it in place."}
      code={`<CommentsPanel
  threads={sortedThreads}
  open={open}
  onOpenChange={setOpen}
  selectedId={selected}
  onSelect={setSelected}
  onResolve={resolve}
  sort={sort}
  onSortChange={setSort}
  composer={<CommentThread comments={[]} emptyTitle="" currentUserId={me} members={members} value={note} onValueChange={setNote} onSubmit={postNote} />}
>
  <CommentThread comments={comments} value={draft} onValueChange={setDraft} onSubmit={post} />
</CommentsPanel>`}
      variants={[
        {
          title: "People first — Open filter",
          about: "Each row: the last author's Avatar, name and time; the anchor in mono before the title, then the latest words; the participants and the count.",
          code: `<CommentsPanel inline threads={threads} open onOpenChange={setOpen} onSelect={setSelected} />`,
          render: <CommentsPanel inline className={W} threads={THREADS} open onOpenChange={noop} onSelect={noop} />,
        },
        {
          title: "Without people — the fallback row",
          about: "Threads without lastAuthor and participants show the title, the preview and one caption line: 3 comments · time.",
          code: `<CommentsPanel inline threads={[{ id, title, preview, count, updatedAt }]} … />`,
          render: (
            <CommentsPanel
              inline
              className={W}
              threads={THREADS.map(({ id, title, preview, count, updatedAt, resolved, context }) => ({ id, title, preview, count, updatedAt, resolved, context }))}
              open
              onOpenChange={noop}
              onSelect={noop}
            />
          ),
        },
        {
          title: "One selected — thread open",
          about: "All threads (ghost) goes back; Resolve (outline) marks the thread resolved. The meta line names the record and the count, e.g. INV-1842 · 3 comments; Open is said to screen readers. The thread itself is a CommentThread.",
          code: `<CommentsPanel inline … selectedId="t1" onResolve={resolve}>
  <CommentThread … />
</CommentsPanel>`,
          render: (
            <CommentsPanel inline className={W} threads={THREADS} open onOpenChange={noop} selectedId="t1" onSelect={noop} onResolve={noop}>
              <CommentThread comments={THREAD.slice(0, 2)} value="" onValueChange={noop} onSubmit={noop} onReply={noop} />
            </CommentsPanel>
          ),
        },
        {
          title: "Empty — comment on this page",
          about: "No threads: a kit Empty and the page comment (a CommentThread with no comments and emptyTitle=\"\").",
          code: `<CommentsPanel inline threads={[]} … emptyTitle="No comments on INV-1842" composer={<CommentThread comments={[]} emptyTitle="" … />} />`,
          render: (
            <CommentsPanel
              inline
              className={W}
              threads={[]}
              open
              onOpenChange={noop}
              onSelect={noop}
              emptyTitle="No comments on INV-1842"
              composer={<CommentThread comments={[]} emptyTitle="" label="Page comment" placeholder="Comment or @mention" currentUserId={ME.id} members={PEOPLE} value="" onValueChange={noop} onSubmit={noop} />}
            />
          ),
        },
        {
          title: "Filtered to none — Resolved",
          about: "Nothing matches the filter.",
          code: `<CommentsPanel inline threads={openThreads} filter="resolved" … />`,
          render: <CommentsPanel inline className={W} threads={THREADS.filter((t) => !t.resolved)} filter="resolved" open onOpenChange={noop} onSelect={noop} />,
        },
        {
          title: "Loading and error",
          about: "Skeletons while loading; a load error with Try again.",
          code: `<CommentsPanel inline threads={[]} loading … />
<CommentsPanel inline threads={[]} error="Couldn't load comments." onRetry={retry} … />`,
          render: (
            <div className={agentDoc.stack}>
              <CommentsPanel inline className={W} threads={[]} loading open onOpenChange={noop} onSelect={noop} />
              <CommentsPanel inline className={W} threads={[]} error="Couldn’t load comments." onRetry={noop} open onOpenChange={noop} onSelect={noop} />
            </div>
          ),
        },
        {
          title: "Docked on wide screens — inline=\"auto\"",
          about: "From --grid-breakpoint-lg (80rem) the open panel docks beside the page as a complementary region; Close swaps it for the trigger. Narrower, the same trigger opens the Drawer at md (384). On a phone the back button reads Threads.",
          code: `<CommentsPanel inline="auto" threads={threads} open={open} onOpenChange={setOpen} selectedId={selected} onSelect={setSelected} onResolve={resolve}>
  <CommentThread … />
</CommentsPanel>`,
          render: <AutoDockDemo />,
        },
        {
          title: "Closed — trigger with count",
          about: "The trigger is a kit Button described by the open count; the Drawer slides in from the right.",
          code: `<CommentsPanel threads={threads} open={open} onOpenChange={setOpen} onSelect={setSelected} />`,
          render: <CommentsPanel threads={THREADS} open={false} onOpenChange={noop} onSelect={noop} />,
        },
      ]}
    />
  );
}

function AutoDockDemo() {
  const [open, setOpen] = useState(true);
  const [selected, setSelected] = useState<string | null>("t1");
  return (
    <CommentsPanel inline="auto" className={W} threads={THREADS} open={open} onOpenChange={setOpen} selectedId={selected} onSelect={setSelected} onResolve={noop}>
      <CommentThread comments={THREAD} value="" onValueChange={noop} onSubmit={noop} onReply={noop} />
    </CommentsPanel>
  );
}
