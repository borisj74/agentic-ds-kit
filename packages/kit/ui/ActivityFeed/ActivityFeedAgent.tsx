"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { ChevronDown, ChevronUp, Flag, Lock, Undo2 } from "lucide-react";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { LoadError } from "../LoadError";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import { arrivalProps, useArrivalGlide, useArrivals } from "../shared/useArrivals";
import { agentSteps, groupByDay, plural, timeLabel, timeOf, undoLeft } from "./activityFeed.logic";
import type { ActivityAgentEvent, ActivityAgentItem, ActivityAgentMarker, ActivityFeedAgentProps } from "./ActivityFeed.types";
import styles from "./ActivityFeed.module.css";
import { nisthaAttr } from "../shared/inspect";

const FEED_ONLY = new Set([
  "variant",
  "filters",
  "defaultFilters",
  "onFiltersChange",
  "onReply",
  "statusChips",
  "statusChip",
  "onStatusChipChange",
  "since",
]);

/** The Avatar marker per actor kind: agents info, people neutral, systems a neutral square. */
const ACTOR_MARK = {
  agent: { tone: "info", shape: "circle" },
  person: { tone: "neutral", shape: "circle" },
  system: { tone: "neutral", shape: "square" },
} as const;

const isMarker = (event: ActivityAgentItem): event is ActivityAgentMarker => event.kind === "marker";

/**
 * variant="agent": an agent's steps on the shared history rail. Each step is a time column (wide), an
 * Avatar marker, the sentence, a meta line and a reason, with Undo and its deadline, or an Undone or
 * Final Badge, at the row end. Below 40rem of block width the time joins the meta line and the end
 * column moves under the copy. No built-in filters: the page puts a FilterBar above it. Marker rows
 * (kind "marker") split the steps with a Badge and a rule; onOpen adds Open to each step. With
 * expanded (null or { id, content }) steps open in place: Open becomes a chevron toggle and the open
 * step's content runs under its copy, beside the rail.
 */
export function ActivityFeedAgent(props: ActivityFeedAgentProps) {
  const {
    events,
    onLoadMore,
    hasMore = false,
    loading = false,
    now: nowProp,
    locale = "en-GB",
    timeZone,
    title = "Activity",
    description,
    error,
    onRetry,
    onOpen,
    expanded,
    className,
    ref,
    ...others
  } = props;
  // undefined keeps the Open button; null or { id, content } opens steps in place.
  const inPlace = expanded !== undefined;
  // Feed-only props (filters, Open, Reply, status chips) have no effect here and stay off the section.
  const rest = Object.fromEntries(
    Object.entries(others).filter(([key]) => !FEED_ONLY.has(key)),
  ) as ComponentPropsWithoutRef<"section">;
  const uid = useId();
  const titleId = `${uid}-title`;
  const leadId = `${uid}-lead`;
  const [tick, setTick] = useState(() => Date.now());
  const now = nowProp ?? tick;
  const [announcement, setAnnouncement] = useState("");
  const pending = useRef<Set<string> | null>(null);
  const undoing = useRef<string | null>(null);
  const eventRefs = useRef(new Map<string, HTMLLIElement>());

  const shown = useMemo(() => agentSteps(events), [events]);
  const stepCount = events.filter((event) => !isMarker(event)).length;

  // Undo countdown: with no now prop, the time ticks once a minute (or at the nearest deadline, if
  // sooner) while any Undo is showing, so "8 min left" counts down and Undo goes at its deadline.
  // The timer stops once no Undo is left.
  const nextDeadline = useMemo(() => {
    const ends = events
      .flatMap((event) => (!isMarker(event) && event.undo && !event.state ? [timeOf({ at: event.undo.until })] : []))
      .filter((end) => end > now);
    return ends.length ? Math.min(...ends) : null;
  }, [events, now]);
  useEffect(() => {
    if (nowProp !== undefined || nextDeadline === null) return;
    const timer = setTimeout(() => setTick(Date.now()), Math.max(0, Math.min(60_000, nextDeadline - Date.now())));
    return () => clearTimeout(timer);
  }, [nowProp, nextDeadline, tick]);
  const days = useMemo(() => groupByDay(shown, now, locale, timeZone), [shown, now, locale, timeZone]);
  const showMore = Boolean(onLoadMore && hasMore);

  function loadMore() {
    if (loading || !onLoadMore) return;
    pending.current = new Set(events.map((event) => event.id));
    setAnnouncement("");
    onLoadMore();
  }

  useEffect(() => {
    const before = pending.current;
    if (!before || loading) return;
    pending.current = null;
    const added = shown.filter((event) => !before.has(event.id));
    setAnnouncement(added.length ? `${plural(added.length, "more step")} loaded.${hasMore ? "" : " That's all the steps."}` : "No more steps.");
    if (!hasMore && added.length) eventRefs.current.get(added[0].id)?.focus();
  }, [shown, loading, hasMore]);

  // Undo removes its own button. Once the page marks the step undone, focus moves to that step so it
  // isn't lost, and the struck row (with its Undone Badge) is what a keyboard user lands on.
  useEffect(() => {
    const id = undoing.current;
    if (!id) return;
    const event = events.find((entry) => entry.id === id);
    if (event && !isMarker(event) && event.state === "undone") {
      undoing.current = null;
      eventRefs.current.get(id)?.focus();
    }
  }, [events]);

  // Rows that show up after the first render slide in once with a short highlight; a page loads still.
  const arrived = useArrivals(events.map((event) => event.id));
  const daysRef = useRef<HTMLDivElement>(null);
  useArrivalGlide(daysRef, arrived);

  function renderMarker(marker: ActivityAgentMarker, last: boolean) {
    const time = typeof marker.at === "number" ? marker.at : Date.parse(marker.at);
    const clock = timeLabel(time, locale, timeZone);
    return (
      <li
        key={marker.id}
        className={cx(styles.agentEvent, styles.agentMarker)}
        data-tone={marker.tone ?? "neutral"}
        {...arrivalProps(arrived, marker.id)}
      >
        <time className={styles.agentTime} dateTime={new Date(time).toISOString()}>
          {clock}
        </time>
        <span className={styles.agentRail} aria-hidden="true">
          <span className={styles.markerDot} />
          {last ? null : <span className={styles.railLine} />}
        </span>
        <div className={styles.markerBody}>
          <Badge size="sm" appearance="soft" tone={marker.tone ?? "neutral"} icon={Flag}>
            {marker.label}
          </Badge>
          <span className={styles.agentMetaTime}>
            <time dateTime={new Date(time).toISOString()}>{clock}</time>
          </span>
          <span className={styles.markerRule} aria-hidden="true" />
        </div>
      </li>
    );
  }

  function renderStep(item: ActivityAgentItem, index: number, dayEvents: ActivityAgentItem[]) {
    const last = index === dayEvents.length - 1;
    if (isMarker(item)) return renderMarker(item, last);
    const event: ActivityAgentEvent = item;
    const id = `${uid}-${event.id}`;
    const time = typeof event.at === "number" ? event.at : Date.parse(event.at);
    const clock = timeLabel(time, locale, timeZone);
    const iso = new Date(time).toISOString();
    const mark = event.actor.kind ? ACTOR_MARK[event.actor.kind] : undefined;
    const left = event.undo && !event.state ? undoLeft(event.undo.until, now, locale, timeZone) : null;
    const undone = event.state === "undone";
    const final = event.state === "final";
    const line = event.reason ?? event.note;
    const open = Boolean(expanded && expanded.id === event.id);
    const panelId = `${id}-panel`;
    // A step whose only end control is the toggle keeps it beside the copy when narrow.
    const toggleOnly = inPlace && Boolean(onOpen) && !left && !undone && !final;
    return (
      <li
        key={event.id}
        ref={(el) => {
          if (el) eventRefs.current.set(event.id, el);
          else eventRefs.current.delete(event.id);
        }}
        className={cx(styles.agentEvent, event.state && event.note && styles.agentFolds, toggleOnly && styles.agentInPlace)}
        data-open={open || undefined}
        {...arrivalProps(arrived, event.id)}
        tabIndex={-1}
      >
        <time className={styles.agentTime} dateTime={iso}>
          {clock}
        </time>
        <span className={styles.agentRail} aria-hidden="true">
          <Avatar name={event.actor.name} initials={event.actor.initials} size="sm" tone={mark?.tone} shape={mark?.shape} />
          {last ? null : <span className={styles.railLine} />}
        </span>
        <div className={styles.agentBody}>
          <p id={`${id}-sentence`} className={cx(styles.agentSentence, undone && styles.agentStruck)}>
            {event.sentence}
          </p>
          <p className={styles.agentMeta}>
            <span className={styles.agentMetaTime}>
              <time dateTime={iso}>{clock}</time> ·{" "}
            </span>
            {event.meta}
          </p>
          {line ? <p className={styles.agentReason}>{line}</p> : null}
        </div>
        {left || undone || final || onOpen ? (
          <div className={styles.agentEnd}>
            {left ? (
              <>
                <Button
                  size="sm"
                  appearance="outline"
                  mode="neutral"
                  iconStart={Undo2}
                  aria-describedby={`${id}-sentence ${id}-until`}
                  onClick={() => {
                    undoing.current = event.id;
                    event.undo?.onUndo();
                  }}
                >
                  Undo
                </Button>
                <span id={`${id}-until`} className={styles.agentDeadline}>
                  {left}
                </span>
              </>
            ) : undone || final ? (
              <>
                <Badge size="sm" appearance="soft" tone="neutral" icon={undone ? Undo2 : Lock}>
                  {undone ? "Undone" : "Final"}
                </Badge>
                {event.note ? <span className={styles.agentNote}>{event.note}</span> : null}
              </>
            ) : null}
            {onOpen && inPlace ? (
              <IconButton
                id={`${id}-open`}
                size="sm"
                appearance="ghost"
                mode="neutral"
                icon={open ? ChevronUp : ChevronDown}
                ariaLabel="Open"
                aria-labelledby={`${id}-open ${id}-sentence`}
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                onClick={() => onOpen(event.id)}
              />
            ) : onOpen ? (
              <Button
                id={`${id}-open`}
                className={styles.agentOpen}
                size="sm"
                appearance="ghost"
                mode="neutral"
                aria-labelledby={`${id}-open ${id}-sentence`}
                onClick={() => onOpen(event.id)}
              >
                Open
              </Button>
            ) : null}
          </div>
        ) : null}
        {open && expanded ? (
          <div id={panelId} className={styles.agentPanel} role="region" aria-labelledby={`${id}-sentence`}>
            {expanded.content}
          </div>
        ) : null}
      </li>
    );
  }

  // The steps failed: a kit LoadError with Try again, a card when it replaces the steps, a line under them otherwise.
  const loadError = error ? (
    <LoadError size={events.length ? "sm" : "md"} message={`Couldn't load activity. ${error}`} onRetry={onRetry} />
  ) : null;
  const errorState = loadError && !events.length ? <div className={styles.loadError}>{loadError}</div> : loadError;

  let body;
  if (!events.length && errorState) {
    body = errorState;
  } else if (!events.length && loading) {
    body = (
      <ul className={styles.skeletons} aria-busy="true">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className={styles.skeletonRow}>
            <Skeleton shape="circle" size="sm" label={index === 0 ? "Loading activity" : ""} />
            <span className={styles.skeletonCopy}>
              <Skeleton lines={2} size="sm" label="" />
            </span>
          </li>
        ))}
      </ul>
    );
  } else if (!events.length) {
    body = <Empty outlined icon="Activity" title="No steps yet" description="Steps your agents take show here as they happen." />;
  } else {
    body = (
      <div ref={daysRef} className={styles.agentDays}>
        {days.map((day) => (
          <section key={day.key} className={styles.agentDay} aria-labelledby={`${uid}-day-${day.key}`}>
            <h3 id={`${uid}-day-${day.key}`} className={styles.agentDayTitle}>
              {day.label}
              <span className={styles.srOnly}>, {plural(day.events.filter((event) => !isMarker(event)).length, "step")}</span>
            </h3>
            <ol className={styles.agentList}>{day.events.map(renderStep)}</ol>
          </section>
        ))}
      </div>
    );
  }

  return (
    <section
      {...rest}
      {...nisthaAttr("activityfeed", rest)}
      ref={ref}
      className={cx(styles.root, styles.agent, className)}
      aria-labelledby={titleId}
    >
      {/* The page's PageHeader names the screen, so the block's heading and count are for screen readers. */}
      <header className={styles.srOnly}>
        <h2 id={titleId}>{title}</h2>
        <p id={leadId}>{description ?? (stepCount ? plural(stepCount, "step") : "No steps yet")}</p>
      </header>

      {body}

      {loading && events.length ? (
        <ul className={styles.skeletons} aria-busy="true">
          {[0, 1].map((index) => (
            <li key={index} className={styles.skeletonRow}>
              <Skeleton shape="circle" size="sm" label={index === 0 ? "Loading more steps" : ""} />
              <span className={styles.skeletonCopy}>
                <Skeleton lines={2} size="sm" label="" />
              </span>
            </li>
          ))}
        </ul>
      ) : null}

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
            {loading ? "Loading…" : "Load earlier days"}
          </Button>
        </div>
      ) : null}

      <p role="status" className={styles.srOnly}>
        {announcement}
      </p>
    </section>
  );
}
