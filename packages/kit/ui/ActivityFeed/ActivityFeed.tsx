"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CircleCheck, CircleX, Clock, type LucideIcon } from "lucide-react";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import { Checkbox } from "../Checkbox";
import { Empty } from "../Empty";
import { FilterButton } from "../FilterButton";
import { LoadError } from "../LoadError";
import { Popover } from "../Popover";
import { SegmentedControl } from "../SegmentedControl";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import { arrivalProps, useArrivalGlide, useArrivals } from "../shared/useArrivals";
import {
  ACTIVITY_TYPES,
  NO_FILTERS,
  TYPE_PLURAL,
  actorsOf,
  chipState,
  digestLine,
  eventSentence,
  groupByDay,
  isFiltered,
  loadedMessage,
  sinceLabel,
  summaryLine,
  timeLabel,
  timeOf,
  toggle,
  typeCounts,
  visibleEvents,
} from "./activityFeed.logic";
import type { ActivityEvent, ActivityFeedEventProps, ActivityFeedFilters, ActivityFeedProps } from "./ActivityFeed.types";
import styles from "./ActivityFeed.module.css";
import { nisthaAttr } from "../shared/inspect";
import { ActivityFeedAgent } from "./ActivityFeedAgent";
import { DigestBody } from "./ActivityFeedDigest";

export type {
  ActivityActor,
  ActivityAgentEvent,
  ActivityEvent,
  ActivityEventType,
  ActivityFeedFilters,
  ActivityFeedAgentProps,
  ActivityFeedEventProps,
  ActivityFeedProps,
  ActivityFeedVariant,
} from "./ActivityFeed.types";

type OpenFilter = "type" | "person" | null;

/* The outcome Badge's icon per tone; the word carries the meaning, the icon backs it up. */
const STATUS_ICON: Partial<Record<BadgeTone, LucideIcon>> = { success: CircleCheck, danger: CircleX, warning: Clock };

/**
 * Events that arrived live: new since the last render and newer than the newest event before
 * them. Rows that Load more appends are older, so they come in still; so does the first render.
 */
function useLiveArrivals(events: ActivityEvent[]): ReadonlyMap<string, number> {
  const fresh = useArrivals(events.map((event) => event.id));
  const newest = events.reduce((max, event) => Math.max(max, timeOf(event)), -Infinity);
  const [frame, setFrame] = useState({ newest, before: Infinity });
  if (frame.newest !== newest) setFrame({ newest, before: frame.newest });
  return useMemo(() => {
    const live = new Map<string, number>();
    for (const event of events) {
      if (fresh.has(event.id) && timeOf(event) > frame.before) live.set(event.id, live.size);
    }
    return live;
  }, [events, fresh, frame.before]);
}

function SkeletonRows({ count, label }: { count: number; label: string }) {
  return (
    <ul className={styles.skeletons} aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className={styles.skeletonRow}>
          <Skeleton shape="circle" size="sm" label={index === 0 ? label : ""} />
          <span className={styles.skeletonCopy}>
            <Skeleton lines={2} size="sm" label="" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Block: what happened across a workspace. Events from people and agents, newest first and grouped
 * by day, filtered by type and by person, with Open and Reply on each event and Load more at the
 * end. Each event reads as one sentence; events that Load more brings in are announced politely.
 * variant="agent" shows an agent's steps with Undo, Undone and Final instead.
 */
export function ActivityFeed(props: ActivityFeedProps) {
  if (props.variant === "agent") return <ActivityFeedAgent {...props} />;
  return <EventFeed {...props} />;
}

function EventFeed(props: ActivityFeedEventProps) {
  const {
    events,
    filters: filtersProp,
    defaultFilters = NO_FILTERS,
    onFiltersChange,
    onOpen,
    onReply,
    onLoadMore,
    hasMore = false,
    loading = false,
    now: nowProp,
    locale = "en-GB",
    timeZone,
    title = "Activity",
    description,
    variant = "feed",
    statusChips,
    statusChip: chipProp,
    onStatusChipChange,
    error,
    onRetry,
    since,
    order = "newest",
    numbered = false,
    className,
    ref,
    ...rest
  } = props;
  const uid = useId();
  const titleId = `${uid}-title`;
  const leadId = `${uid}-lead`;
  const [renderedAt] = useState(() => Date.now());
  const now = nowProp ?? renderedAt;
  const [innerFilters, setInnerFilters] = useState<ActivityFeedFilters>(defaultFilters);
  const filters = filtersProp ?? innerFilters;
  const [innerChip, setInnerChip] = useState<string | null>(null);
  const chip = chipProp !== undefined ? chipProp : innerChip;
  const history = variant === "history";
  const digest = variant === "digest";
  const filtered = isFiltered(filters) || chip !== null;
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);
  const [announcement, setAnnouncement] = useState("");
  const pending = useRef<Set<string> | null>(null);
  const eventRefs = useRef(new Map<string, HTMLLIElement>());
  const daysRef = useRef<HTMLDivElement>(null);
  const arrived = useLiveArrivals(events);
  useArrivalGlide(daysRef, arrived);

  const oldestFirst = history && order === "oldest";
  const shown = useMemo(() => {
    const list = visibleEvents(events, filters, chip);
    // Oldest first: a stable sort keeps same-time events in their given order.
    return oldestFirst ? [...list].sort((a, b) => timeOf(a) - timeOf(b)) : list;
  }, [events, filters, chip, oldestFirst]);
  // numbered (history): 1 for the oldest shown event, whatever the order.
  const steps = useMemo(() => {
    const map = new Map<string, number>();
    if (!history || !numbered) return map;
    [...shown].sort((a, b) => timeOf(a) - timeOf(b)).forEach((event, index) => map.set(event.id, index + 1));
    return map;
  }, [history, numbered, shown]);
  const days = useMemo(() => groupByDay(shown, now, locale, timeZone), [shown, now, locale, timeZone]);
  const actors = useMemo(() => actorsOf(events), [events]);
  const counts = useMemo(() => typeCounts(events), [events]);
  const nameOf = (id: string) => actors.find((actor) => actor.id === id)?.name ?? id;

  function announce(nextFilters: ActivityFeedFilters, nextChip: string | null) {
    const count = visibleEvents(events, nextFilters, nextChip).length;
    setAnnouncement(
      isFiltered(nextFilters) || nextChip !== null
        ? `${summaryLine(events.length, count, true, history)}.`
        : "Filters cleared. Showing all activity.",
    );
  }

  function setFilters(next: ActivityFeedFilters) {
    if (filtersProp === undefined) setInnerFilters(next);
    onFiltersChange?.(next);
    announce(next, chip);
  }

  function setChip(next: string | null) {
    if (chipProp === undefined) setInnerChip(next);
    onStatusChipChange?.(next);
    announce(filters, next);
  }

  // Clear filters resets the Type and Person filters and the status chip.
  function clearAll() {
    if (isFiltered(filters)) {
      if (filtersProp === undefined) setInnerFilters(NO_FILTERS);
      onFiltersChange?.(NO_FILTERS);
    }
    if (chip !== null) {
      if (chipProp === undefined) setInnerChip(null);
      onStatusChipChange?.(null);
    }
    setAnnouncement("Filters cleared. Showing all activity.");
  }

  function loadMore() {
    if (loading || !onLoadMore) return;
    pending.current = new Set(events.map((event) => event.id));
    setAnnouncement("");
    onLoadMore();
  }

  // After Load more: once loading is over and the events changed, say what came in. If the button
  // is gone (nothing more to load), focus moves to the first new event that shows.
  useEffect(() => {
    const before = pending.current;
    if (!before || loading) return;
    pending.current = null;
    const added = events.filter((event) => !before.has(event.id));
    const addedShown = added.filter((event) => shown.includes(event));
    setAnnouncement(loadedMessage(added.length, addedShown.length, filtered, hasMore));
    if (!hasMore && addedShown.length) {
      const first = shown.find((event) => !before.has(event.id));
      if (first) eventRefs.current.get(first.id)?.focus();
    }
  }, [events, loading, hasMore, shown, filtered]);

  const typeChip = chipState(filters.types, (id) => TYPE_PLURAL[id as ActivityEvent["type"]]);
  const personChip = chipState(filters.people, nameOf);
  const showMore = Boolean(onLoadMore && hasMore);

  const clearButton = (
    <Button size="sm" appearance="ghost" mode="neutral" onClick={clearAll}>
      Clear filters
    </Button>
  );

  // history: a time column, the shared rail (12px dot, 1px line to the next event of the same day),
  // the sentence and detail, and the status word at the end. Narrow, time and status join a meta line.
  function renderHistoryEvent(event: ActivityEvent, index: number, dayEvents: ActivityEvent[]) {
    const id = `${uid}-${event.id}`;
    const time = timeOf(event);
    const clock = timeLabel(time, locale, timeZone);
    const agent = event.actor.kind === "agent";
    const last = index === dayEvents.length - 1;
    const tone = event.status?.tone;
    const step = steps.get(event.id);
    return (
      <li
        key={event.id}
        ref={(el) => {
          if (el) eventRefs.current.set(event.id, el);
          else eventRefs.current.delete(event.id);
        }}
        className={cx(styles.event, styles.historyEvent)}
        tabIndex={-1}
      >
        <p id={`${id}-sentence`} className={styles.srOnly}>
          {`${step ? `Step ${step}. ` : ""}${eventSentence(event, now, locale, timeZone)}`}
        </p>
        <div className={styles.historyRow} aria-hidden="true">
          <time className={styles.historyTime} dateTime={new Date(time).toISOString()}>
            {clock}
          </time>
          <span className={styles.rail}>
            {step ? (
              <span
                className={cx(
                  styles.step,
                  tone === "danger" && styles.stepDanger,
                  tone === "warning" && styles.stepWarning,
                  tone !== "danger" && tone !== "warning" && step === steps.size && styles.stepLatest,
                )}
                data-tone={tone}
              >
                {step}
              </span>
            ) : (
              // data-tone is a hook for blocks that restyle the dot; it changes nothing here.
              <span
                className={cx(styles.dot, tone === "danger" && styles.dotDanger, tone === "warning" && styles.dotWarning)}
                data-tone={tone}
              />
            )}
            {last ? null : <span className={styles.railLine} />}
          </span>
          <div className={cx(styles.historyBody, last && styles.historyBodyLast)}>
            <div className={styles.copy}>
              <p className={styles.line}>
                <span className={styles.actor}>{event.actor.name}</span>
                {agent ? (
                  <>
                    {" "}
                    <Badge size="sm" appearance="soft" tone="neutral">
                      Agent
                    </Badge>
                  </>
                ) : null}{" "}
                {event.verb} <span className={styles.object}>{event.object}</span>
              </p>
              {event.detail ? <p className={styles.historyDetail}>{event.detail}</p> : null}
              <p className={styles.historyMeta}>
                {clock}
                {event.status ? ` · ${event.status.label}` : null}
              </p>
            </div>
            {event.status ? (
              <span className={cx(styles.historyStatus, tone && styles[`tone-${tone}`])}>{event.status.label}</span>
            ) : null}
          </div>
        </div>
      </li>
    );
  }

  // The outcome Badge at the end of the verb line, with its tone icon.
  function renderStatus(event: ActivityEvent) {
    if (!event.status) return null;
    const tone = event.status.tone ?? "neutral";
    return (
      <>
        {" "}
        <span className={styles.status}>
          <Badge size="sm" appearance="soft" tone={tone} icon={STATUS_ICON[tone]}>
            {event.status.label}
          </Badge>
        </span>
      </>
    );
  }

  function rowRef(eventId: string) {
    return (el: HTMLLIElement | null) => {
      if (el) eventRefs.current.set(eventId, el);
      else eventRefs.current.delete(eventId);
    };
  }

  // Reply (comments) and Open at the row end, named by the actor and the object.
  function renderActions(event: ActivityEvent, id: string) {
    const reply = onReply && event.type === "comment" && event.canReply !== false;
    if (!onOpen && !reply) return null;
    return (
      <div className={styles.actions}>
        {/* Hidden name parts: Open + the object, Reply to + the actor. */}
        {onOpen ? (
          <span id={`${id}-object`} className={styles.srOnly}>
            {event.object}
          </span>
        ) : null}
        {reply ? (
          <span id={`${id}-to`} className={styles.srOnly}>
            to {event.actor.name}
          </span>
        ) : null}
        {reply ? (
          <Button
            id={`${id}-reply`}
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconStart="Reply"
            aria-labelledby={`${id}-reply ${id}-to`}
            onClick={() => onReply(event.id)}
          >
            Reply
          </Button>
        ) : null}
        {onOpen ? (
          <Button
            id={`${id}-open`}
            className={styles.open}
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconStart="ArrowUpRight"
            ariaLabel="Open"
            aria-labelledby={`${id}-open ${id}-object`}
            onClick={() => onOpen(event.id)}
          />
        ) : null}
      </div>
    );
  }

  function renderEvent(event: ActivityEvent) {
    const id = `${uid}-${event.id}`;
    const time = timeOf(event);
    const agent = event.actor.kind === "agent";
    return (
      <li
        key={event.id}
        ref={(el) => {
          if (el) eventRefs.current.set(event.id, el);
          else eventRefs.current.delete(event.id);
        }}
        className={styles.event}
        tabIndex={-1}
        {...arrivalProps(arrived, event.id)}
      >
        <p id={`${id}-sentence`} className={styles.srOnly}>
          {eventSentence(event, now, locale, timeZone)}
        </p>
        <div className={styles.eventBody} aria-hidden="true">
          {/* Tint says kind: agents info, people neutral. The Agent Badge says it in words. */}
          <Avatar
            className={styles.avatar}
            name={event.actor.name}
            src={event.actor.src}
            initials={event.actor.initials}
            tone={agent ? "info" : "neutral"}
            size="sm"
          />
          <div className={styles.copy}>
            <p className={styles.line}>
              <span className={styles.actor}>{event.actor.name}</span>
              {agent ? (
                <>
                  {" "}
                  <Badge size="sm" appearance="soft" tone="neutral">
                    Agent
                  </Badge>
                </>
              ) : null}{" "}
              {event.verb} <span className={styles.object}>{event.object}</span>
              {renderStatus(event)}
            </p>
            {event.detail ? <p className={agent ? styles.detail : styles.quote}>{event.detail}</p> : null}
          </div>
          <time className={styles.time} dateTime={new Date(time).toISOString()}>
            {timeLabel(time, locale, timeZone)}
          </time>
        </div>
        {renderActions(event, id)}
      </li>
    );
  }

  // The feed failed: a kit LoadError with Try again, a card when it replaces the feed, a line under the list otherwise.
  const loadError = error ? (
    <LoadError size={events.length ? "sm" : "md"} message={`Couldn't load activity. ${error}`} onRetry={onRetry} />
  ) : null;
  const errorState = loadError && !events.length ? <div className={styles.loadError}>{loadError}</div> : loadError;

  let body;
  if (!events.length && errorState) {
    body = errorState;
  } else if (!events.length && loading) {
    body = <SkeletonRows count={4} label="Loading activity" />;
  } else if (!events.length) {
    body = (
      <Empty
        outlined
        icon="Activity"
        title="No activity yet"
        description={
          history
            ? "Events show here as they happen."
            : "Comments, changes, agent runs, members and billing show here as they happen."
        }
      />
    );
  } else if (!shown.length) {
    body = (
      <Empty
        outlined
        icon="Filter"
        title="Nothing matches these filters"
        description={
          hasMore
            ? "Nothing loaded so far matches. Clear the filters, or load more activity."
            : "Try another type or person, or clear the filters."
        }
        actions={
          <Button size="sm" appearance="outline" mode="neutral" onClick={clearAll}>
            Clear filters
          </Button>
        }
      />
    );
  } else if (digest) {
    body = (
      <div ref={daysRef}>
        <DigestBody
          events={shown}
          uid={uid}
          now={now}
          locale={locale}
          timeZone={timeZone}
          arrived={arrived}
          onOpen={onOpen}
          sentence={(event) => eventSentence(event, now, locale, timeZone)}
          status={renderStatus}
          actions={renderActions}
          rowRef={rowRef}
        />
      </div>
    );
  } else {
    body = (
      <div ref={daysRef} className={cx(styles.days, history && styles.historyDays)}>
        {days.map((day) => (
          <section key={day.key} className={styles.day} aria-labelledby={`${uid}-day-${day.key}`}>
            <h3 id={`${uid}-day-${day.key}`} className={styles.dayTitle}>
              {day.label}
              {history ? null : (
                <span className={styles.dayCount} aria-hidden="true">
                  {" · "}
                  {day.events.length}
                </span>
              )}
              <span className={styles.srOnly}>, {day.events.length === 1 ? "1 event" : `${day.events.length} events`}</span>
            </h3>
            <ol className={cx(styles.list, history && styles.historyList)}>
              {history ? day.events.map(renderHistoryEvent) : day.events.map(renderEvent)}
            </ol>
          </section>
        ))}
      </div>
    );
  }

  return (
    <section {...rest} {...nisthaAttr("activityfeed", rest)} ref={ref} className={cx(styles.root, history && styles.history, className)} aria-labelledby={titleId}>
      <header className={styles.head}>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p id={leadId} className={styles.lead}>
            {description ??
              (loading && !events.length
                ? "Loading…"
                : error && !events.length
                  ? "Couldn't load events"
                  : digest && !filtered
                    ? digestLine(
                        shown.length,
                        shown.filter((event) => event.needsYou).length,
                        since === undefined ? null : sinceLabel(timeOf({ at: since }), locale, timeZone),
                      )
                    : summaryLine(events.length, shown.length, filtered, history))}
          </p>
        </div>
        {events.length && statusChips?.length ? (
          <div className={styles.chips}>
            <SegmentedControl
              size="sm"
              ariaLabel="Filter activity"
              items={[{ value: "", label: "All" }, ...statusChips.map((word) => ({ value: word, label: word }))]}
              value={chip ?? ""}
              onChange={(value) => setChip(value === "" ? null : value)}
            />
          </div>
        ) : null}
        {events.length && !history ? (
          <div className={styles.filters} role="group" aria-label="Filter activity">
            <Popover
              label="Filter by type"
              open={openFilter === "type"}
              onOpenChange={(open) => setOpenFilter(open ? "type" : null)}
              trigger={
                <FilterButton size="sm" open={openFilter === "type"} {...typeChip}>
                  Type
                </FilterButton>
              }
            >
              <fieldset className={styles.options}>
                <legend className={styles.optionsTitle}>Show types</legend>
                {ACTIVITY_TYPES.map((type) => (
                  <Checkbox
                    key={type}
                    id={`${uid}-type-${type}`}
                    size="sm"
                    label={`${TYPE_PLURAL[type]} (${counts[type]})`}
                    checked={filters.types.includes(type)}
                    onChange={() => setFilters({ ...filters, types: toggle(filters.types, type) })}
                  />
                ))}
              </fieldset>
            </Popover>
            <Popover
              label="Filter by person"
              open={openFilter === "person"}
              onOpenChange={(open) => setOpenFilter(open ? "person" : null)}
              trigger={
                <FilterButton size="sm" open={openFilter === "person"} {...personChip}>
                  Person
                </FilterButton>
              }
            >
              <fieldset className={styles.options}>
                <legend className={styles.optionsTitle}>Show people and agents</legend>
                {actors.map((actor) => (
                  <Checkbox
                    key={actor.id}
                    id={`${uid}-person-${actor.id}`}
                    size="sm"
                    label={actor.kind === "agent" ? `${actor.name} (agent)` : actor.name}
                    checked={filters.people.includes(actor.id)}
                    onChange={() => setFilters({ ...filters, people: toggle(filters.people, actor.id) })}
                  />
                ))}
              </fieldset>
            </Popover>
            {filtered ? clearButton : null}
          </div>
        ) : null}
      </header>

      {body}

      {loading && events.length ? <SkeletonRows count={2} label="Loading more activity" /> : null}

      {events.length && errorState ? errorState : null}

      {showMore && !error ? (
        <div className={styles.more}>
          <Button
            size="sm"
            appearance="outline"
            mode="neutral"
            aria-busy={loading || undefined}
            aria-describedby={leadId}
            onClick={loadMore}
          >
            {loading ? "Loading…" : "Load more"}
          </Button>
        </div>
      ) : null}

      <p role="status" className={styles.srOnly}>
        {announcement}
      </p>
    </section>
  );
}
