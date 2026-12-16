"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, X } from "lucide-react";
import { Avatar } from "../Avatar";
import { AvatarGroup } from "../AvatarGroup";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Drawer } from "../Drawer";
import { DropdownMenu } from "../DropdownMenu";
import { Empty } from "../Empty";
import { SegmentedControl } from "../SegmentedControl";
import { Skeleton } from "../Skeleton";
import { LoadError } from "../LoadError";
import { cx } from "../shared/cx";
import { NARROW_QUERY, WIDE_QUERY, useMediaQuery } from "../shared/useMediaQuery";
import { useIsClient } from "../shared/useIsClient";
import type { CommentsFilter, CommentsPanelProps, CommentsSort, CommentThreadSummary } from "./CommentsPanel.types";
import styles from "./CommentsPanel.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { CommentsPanelProps, CommentThreadPerson, CommentThreadSummary, CommentsFilter, CommentsSort } from "./CommentsPanel.types";

/**
 * A side panel hosting the comment threads for a page: Open / Resolved / All, thread previews, and the
 * selected thread (pass a kit CommentThread as children). Built on kit Drawer and SegmentedControl.
 */
export function CommentsPanel({
  threads,
  open,
  onOpenChange,
  selectedId = null,
  onSelect,
  onResolve,
  filter: filterProp,
  onFilterChange,
  sort = "newest",
  onSortChange,
  children,
  composer,
  label = "Comments",
  emptyTitle = "No comments yet",
  emptyDescription = "Select a line to comment on it, or leave a note for the whole page.",
  inline = false,
  showTrigger,
  loading = false,
  error,
  onRetry,
  className,
  ref,
  ...rest
}: CommentsPanelProps) {
  const [ownFilter, setOwnFilter] = useState<CommentsFilter>("open");
  const filter = filterProp ?? ownFilter;
  const setFilter = (next: CommentsFilter) => {
    if (filterProp === undefined) setOwnFilter(next);
    onFilterChange?.(next);
  };
  const triggerRef = useRef<HTMLButtonElement>(null);
  const countId = useId();
  const openCount = threads.filter((thread) => !thread.resolved).length;
  const resolvedCount = threads.length - openCount;
  const selected = selectedId ? threads.find((thread) => thread.id === selectedId) : undefined;
  // On a phone, Close, Back and Resolve grow to md (36) for touch.
  const narrow = useMediaQuery(NARROW_QUERY);
  // "auto": docked beside the page from --grid-breakpoint-lg while open, the Drawer below that.
  // The 80rem query reads false on the server and during hydration, so wait for the client before choosing.
  const wide = useMediaQuery(WIDE_QUERY);
  const ready = useIsClient();
  const { docked, drawer: useDrawer } = panelPlacement({ inline, open, wide, ready });

  const body = (
    <Body
      threads={threads}
      filter={filter}
      setFilter={setFilter}
      sort={sort}
      onSortChange={onSortChange}
      openCount={openCount}
      resolvedCount={resolvedCount}
      selected={selected}
      controlSize={narrow ? "md" : "sm"}
      onSelect={onSelect}
      onResolve={onResolve}
      composer={composer}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      loading={loading}
      error={error}
      onRetry={onRetry}
    >
      {children}
    </Body>
  );

  if (docked) {
    const close = () => {
      onOpenChange(false);
      // Auto mode swaps the docked panel for its trigger: hand focus to it.
      if (inline === "auto") requestAnimationFrame(() => triggerRef.current?.focus());
    };
    return (
      <div {...rest} {...nisthaAttr("commentspanel", rest)} ref={ref} className={cx(styles.inline, className)} role="complementary" aria-label={label} aria-busy={loading || undefined}>
        <header className={styles.inlineHeader}>
          <h2 className={styles.inlineTitle}>{label}</h2>
          <span className={styles.spacer} />
          <Button size={narrow ? "md" : "sm"} appearance="ghost" mode="neutral" iconStart={X} ariaLabel={`Close ${label.toLowerCase()}`} onClick={close} />
        </header>
        <div className={styles.inlineBody}>{body}</div>
      </div>
    );
  }

  const trigger = showTrigger ?? true;
  return (
    <div {...rest} {...nisthaAttr("commentspanel", rest)} ref={ref} className={cx(styles.root, className)}>
      {trigger ? (
        <span className={styles.trigger}>
          <Button
            ref={triggerRef}
            size="sm"
            appearance="outline"
            mode="neutral"
            iconStart={MessageCircle}
            aria-expanded={open}
            aria-describedby={openCount ? countId : undefined}
            onClick={() => onOpenChange(!open)}
          >
            {label}
          </Button>
          {openCount ? (
            <Badge id={countId} className={styles.triggerBadge} tone="neutral" size="sm">
              {`${openCount} open`}
            </Badge>
          ) : null}
        </span>
      ) : null}
      {useDrawer ? (
        <Drawer
          open={open}
          title={label}
          description={loading ? undefined : `${openCount} open · ${resolvedCount} resolved`}
          side="right"
          size="md"
          onClose={() => {
            onOpenChange(false);
            requestAnimationFrame(() => triggerRef.current?.focus());
          }}
        >
          <div className={styles.drawerBody} aria-busy={loading || undefined}>
            {body}
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}

/**
 * Where the panel renders. inline={true} is always docked. inline="auto" docks from --grid-breakpoint-lg while
 * open and uses the Drawer below that, but only once the client has resolved the query: until then (server
 * markup, hydration) it renders the trigger alone, so a wide first paint never flashes the Drawer.
 */
export function panelPlacement({
  inline,
  open,
  wide,
  ready,
}: {
  inline: boolean | "auto";
  open: boolean;
  wide: boolean;
  ready: boolean;
}): { docked: boolean; drawer: boolean } {
  if (inline === true) return { docked: true, drawer: false };
  if (inline !== "auto") return { docked: false, drawer: true };
  if (!ready) return { docked: false, drawer: false };
  return { docked: wide && open, drawer: !wide };
}

function Body({
  threads,
  filter,
  setFilter,
  sort,
  onSortChange,
  openCount,
  resolvedCount,
  selected,
  controlSize,
  onSelect,
  onResolve,
  composer,
  emptyTitle,
  emptyDescription,
  loading,
  error,
  onRetry,
  children,
}: {
  threads: CommentThreadSummary[];
  filter: CommentsFilter;
  setFilter: (filter: CommentsFilter) => void;
  sort: CommentsSort;
  onSortChange?: (sort: CommentsSort) => void;
  openCount: number;
  resolvedCount: number;
  selected?: CommentThreadSummary;
  controlSize: "sm" | "md";
  onSelect: (id: string | null) => void;
  onResolve?: (id: string) => void;
  composer?: CommentsPanelProps["composer"];
  emptyTitle: string;
  emptyDescription: string;
  loading: boolean;
  error?: string;
  onRetry?: () => void;
  children?: CommentsPanelProps["children"];
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const titleId = useId();
  const lastSelected = useRef<string | null>(null);
  const pendingBack = useRef(false);
  // Rows that arrive after the list first shows rise in once; the first load stays still.
  const idsKey = threads.map((thread) => thread.id).join("\n");
  const [rows, setRows] = useState(() => ({ key: idsKey, seen: new Set(threads.map((thread) => thread.id)), arrived: new Set<string>() }));
  if (rows.key !== idsKey) {
    const seen = new Set(rows.seen);
    const arrived = new Set(rows.arrived);
    for (const thread of threads) {
      if (!seen.has(thread.id)) {
        seen.add(thread.id);
        arrived.add(thread.id);
      }
    }
    setRows({ key: idsKey, seen, arrived });
  }
  const settle = (id: string) =>
    setRows((current) => {
      if (!current.arrived.has(id)) return current;
      const arrived = new Set(current.arrived);
      arrived.delete(id);
      return { ...current, arrived };
    });
  // Back to the list: focus the thread that was open.
  useLayoutEffect(() => {
    if (!pendingBack.current || selected) return;
    pendingBack.current = false;
    const id = lastSelected.current;
    const target = id ? listRef.current?.querySelector<HTMLElement>(`[data-thread="${CSS.escape(id)}"]`) : null;
    (target ?? listRef.current?.querySelector<HTMLElement>("button"))?.focus();
  });

  if (loading) {
    return (
      <div className={styles.loading}>
        <Skeleton shape="rect" width="100%" height="var(--space-8)" />
        {[0, 1, 2].map((row) => (
          <div key={row} className={styles.loadingRow}>
            <Skeleton width="55%" size="sm" />
            <Skeleton width="80%" size="sm" />
          </div>
        ))}
      </div>
    );
  }
  if (error) return <LoadError message={error} onRetry={onRetry} />;

  if (selected) {
    return (
      <div className={styles.detail}>
        <div className={styles.detailBar}>
          <Button
            size={controlSize}
            appearance="ghost"
            mode="neutral"
            iconStart={ArrowLeft}
            autoFocus
            onClick={() => {
              pendingBack.current = true;
              onSelect(null);
            }}
          >
            {controlSize === "md" ? "Threads" : "All threads"}
          </Button>
          {onResolve && !selected.resolved ? (
            <Button size={controlSize} appearance="outline" mode="neutral" iconStart="Check" onClick={() => onResolve(selected.id)}>
              Resolve
            </Button>
          ) : selected.resolved ? (
            <Badge tone="success" size="sm">
              Resolved
            </Badge>
          ) : null}
        </div>
        <h3 id={titleId} className={styles.detailTitle}>
          {selected.title}
        </h3>
        <p className={styles.detailMeta}>
          {[selected.context, `${selected.count} ${selected.count === 1 ? "comment" : "comments"}`, selected.resolved ? "Resolved" : null].filter(Boolean).join(" · ")}
          {selected.resolved ? null : <span className={styles.srOnly}> · Open</span>}
        </p>
        <div className={styles.detailThread} role="group" aria-labelledby={titleId}>
          {children}
        </div>
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className={styles.emptyWrap}>
        <Empty title={emptyTitle} description={emptyDescription} icon="MessageCircle" />
        {composer}
      </div>
    );
  }

  const shown = threads.filter((thread) => (filter === "all" ? true : filter === "resolved" ? thread.resolved : !thread.resolved));
  return (
    <div className={styles.listView}>
      <div className={styles.listBar}>
        <SegmentedControl
          size="sm"
          ariaLabel="Show threads"
          value={filter}
          onChange={(value) => setFilter(value as CommentsFilter)}
          items={[
            { value: "open", label: `Open ${openCount}` },
            { value: "resolved", label: `Resolved ${resolvedCount}` },
            { value: "all", label: `All ${threads.length}` },
          ]}
        />
        {onSortChange ? (
          <DropdownMenu
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconStart="ListFilter"
            ariaLabel="Sort threads"
            align="end"
            onSelect={(id) => {
              if (id !== sort) onSortChange(id as CommentsSort);
            }}
            groups={[
              {
                heading: "Sort threads",
                selection: "radio",
                items: SORTS.map((item) => ({ ...item, selected: item.id === sort })),
              },
            ]}
          />
        ) : null}
      </div>
      {shown.length === 0 ? (
        <Empty
          title={filter === "resolved" ? "Nothing resolved yet" : "No open threads"}
          description={filter === "resolved" ? "Resolved threads move here so the open list stays short." : "Every thread on this page is resolved."}
          icon="CircleCheck"
        />
      ) : (
        <ul key={filter} ref={listRef} className={styles.list}>
          {shown.map((thread) => (
            <li
              key={thread.id}
              className={cx(styles.row, rows.arrived.has(thread.id) && styles.arrived)}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) settle(thread.id);
              }}
            >
              <button
                type="button"
                className={styles.thread}
                data-thread={thread.id}
                onClick={() => {
                  lastSelected.current = thread.id;
                  onSelect(thread.id);
                }}
              >
                {thread.lastAuthor ? <PersonRow thread={thread} author={thread.lastAuthor} /> : <PlainRow thread={thread} />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {composer}
    </div>
  );
}

const SORTS: { id: CommentsSort; label: string }[] = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "document", label: "Invoice order" },
];

const countLabel = (count: number) => `${count} ${count === 1 ? "comment" : "comments"}`;

/** Anchor in mono, then the title; resolved threads say so to screen readers. */
function ThreadTitle({ thread }: { thread: CommentThreadSummary }) {
  return (
    <>
      {thread.anchor ? <span className={styles.threadAnchor}>{thread.anchor}</span> : null}
      <span className={styles.threadTitle}>
        {thread.title}
        {thread.resolved ? <span className={styles.srOnly}> (resolved)</span> : null}
      </span>
    </>
  );
}

/** No people on the thread: title, one-line preview, then "3 comments · Nov 20, 10:26". */
function PlainRow({ thread }: { thread: CommentThreadSummary }) {
  return (
    <span className={styles.threadText}>
      <span className={styles.threadLine}>
        <ThreadTitle thread={thread} />
      </span>
      <span className={styles.threadPreview}>{thread.preview}</span>
      <span className={styles.threadMeta}>
        {countLabel(thread.count)} · <time className={styles.threadTime}>{thread.updatedAt}</time>
      </span>
    </span>
  );
}

/** People first: who wrote last and when, where and what, then who is in the thread and how many comments. */
function PersonRow({ thread, author }: { thread: CommentThreadSummary; author: NonNullable<CommentThreadSummary["lastAuthor"]> }) {
  const people = thread.participants ?? [];
  return (
    <>
      <Avatar size="sm" name={author.name} initials={author.initials} src={author.avatarSrc} aria-hidden="true" className={styles.threadAvatar} />
      <span className={styles.threadText}>
        <span className={styles.threadHead}>
          <span className={styles.threadAuthor}>{author.name}</span>
          <time className={styles.threadTime}>{thread.updatedAt}</time>
        </span>
        <span className={styles.threadBody}>
          <ThreadTitle thread={thread} />
          <span className={styles.threadPreviewInline}> · {thread.preview}</span>
        </span>
        <span className={styles.threadFoot}>
          {people.length ? (
            <>
              <AvatarGroup
                size="xs"
                max={3}
                aria-hidden="true"
                items={people.map((person) => ({ name: person.name, initials: person.initials, src: person.avatarSrc }))}
              />
              <span className={styles.srOnly}>{`With ${people.map((person) => person.name).join(", ")}. `}</span>
            </>
          ) : null}
          <span className={styles.threadMeta}>{countLabel(thread.count)}</span>
        </span>
      </span>
    </>
  );
}
