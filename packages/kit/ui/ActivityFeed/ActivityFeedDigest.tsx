"use client";

import { useState, type ReactNode } from "react";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { cx } from "../shared/cx";
import { arrivalProps } from "../shared/useArrivals";
import { dayKey, foldSummary, foldToggleLabel, foldsByActor, plural, timeLabel, timeOf, type ActivityFold } from "./activityFeed.logic";
import type { ActivityEvent } from "./ActivityFeed.types";
import styles from "./ActivityFeed.module.css";

interface DigestBodyProps {
  /** The events that show, newest first. */
  events: ActivityEvent[];
  uid: string;
  now: number;
  locale: string;
  timeZone?: string;
  arrived: ReadonlyMap<string, number>;
  onOpen?: (eventId: string) => void;
  /** The event's one-sentence name for screen readers. */
  sentence: (event: ActivityEvent) => string;
  /** The status Badge with its tone icon, as the feed draws it. */
  status: (event: ActivityEvent) => ReactNode;
  /** Reply and Open for a row, as the feed draws them. */
  actions: (event: ActivityEvent, id: string) => ReactNode;
  /** Keeps each row's element so focus can move to it after Load more. */
  rowRef: (eventId: string) => (el: HTMLLIElement | null) => void;
}

/** The group label: the name in ink and its count quiet beside it; the h3 name carries the count in words. */
function GroupTitle({ id, label, count }: { id: string; label: string; count: number }) {
  return (
    <h3 id={id} className={styles.dayTitle}>
      {label}
      <span className={styles.dayCount} aria-hidden="true">
        {" · "}
        {count}
      </span>
      <span className={styles.srOnly}>, {plural(count, "event")}</span>
    </h3>
  );
}

/**
 * variant="digest": a handover note. The events that need someone lead in their own card, each with
 * its reason and one sm outline action (it calls onOpen). Everything else folds by who did it: one
 * line per person or agent with the count, what they touched and the latest time; the chevron opens
 * the full rows with Reply and Open.
 */
export function DigestBody({ events, uid, now, locale, timeZone, arrived, onOpen, sentence, status, actions, rowRef }: DigestBodyProps) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  // The longest wait leads: Needs you runs oldest first, so what has sat longest is read first.
  const needs = events.filter((event) => event.needsYou).reverse();
  const folds = foldsByActor(events.filter((event) => !event.needsYou));
  const today = dayKey(now, timeZone);

  // A time from an earlier day carries its weekday: "Wed 20:00".
  const clock = (time: number) => {
    const label = timeLabel(time, locale, timeZone);
    if (dayKey(time, timeZone) === today) return label;
    return `${new Intl.DateTimeFormat(locale, { timeZone, weekday: "short" }).format(time)} ${label}`;
  };

  function toggle(actorId: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(actorId)) next.delete(actorId);
      else next.add(actorId);
      return next;
    });
  }

  function renderNeed(event: ActivityEvent) {
    const id = `${uid}-${event.id}`;
    const agent = event.actor.kind === "agent";
    const reason = event.needsYou?.reason ?? event.detail;
    return (
      <li key={event.id} ref={rowRef(event.id)} className={styles.need} tabIndex={-1} {...arrivalProps(arrived, event.id)}>
        <p className={styles.srOnly}>
          {sentence(event)}
          {event.needsYou?.reason ? ` ${event.needsYou.reason}` : null}
        </p>
        <div className={styles.needBody} aria-hidden="true">
          <Avatar name={event.actor.name} src={event.actor.src} initials={event.actor.initials} tone={agent ? "info" : "neutral"} size="md" />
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
              {status(event)}
            </p>
            {reason ? <p className={styles.detail}>{reason}</p> : null}
          </div>
        </div>
        {onOpen ? (
          <div className={styles.needAction}>
            <span id={`${id}-object`} className={styles.srOnly}>
              {event.object}
            </span>
            <Button
              id={`${id}-action`}
              size="sm"
              appearance="outline"
              mode="neutral"
              aria-labelledby={`${id}-action ${id}-object`}
              onClick={() => onOpen(event.id)}
            >
              {event.needsYou?.action ?? "Open"}
            </Button>
          </div>
        ) : null}
      </li>
    );
  }

  function renderFoldRow(event: ActivityEvent) {
    const id = `${uid}-${event.id}`;
    const time = timeOf(event);
    const agent = event.actor.kind === "agent";
    return (
      <li key={event.id} ref={rowRef(event.id)} className={styles.foldRow} tabIndex={-1} {...arrivalProps(arrived, event.id)}>
        <p className={styles.srOnly}>{sentence(event)}</p>
        <div className={styles.foldRowBody} aria-hidden="true">
          <time className={styles.foldTime} dateTime={new Date(time).toISOString()}>
            {clock(time)}
          </time>
          <div className={styles.copy}>
            <p className={styles.line}>
              {event.verb} <span className={styles.object}>{event.object}</span>
              {status(event)}
            </p>
            {event.detail ? <p className={agent ? styles.detail : styles.quote}>{event.detail}</p> : null}
          </div>
        </div>
        {actions(event, id)}
      </li>
    );
  }

  function renderFold(fold: ActivityFold) {
    const isOpen = open.has(fold.actor.id);
    const panelId = `${uid}-fold-${fold.actor.id}`;
    const agent = fold.actor.kind === "agent";
    const single = fold.events.length === 1 ? fold.events[0] : null;
    return (
      <li key={fold.actor.id} className={styles.fold} {...arrivalProps(arrived, fold.events[0].id)}>
        <div className={styles.foldHead}>
          <span aria-hidden="true">
            <Avatar name={fold.actor.name} src={fold.actor.src} initials={fold.actor.initials} tone={agent ? "info" : "neutral"} size="sm" />
          </span>
          <p className={styles.foldLine}>
            <span className={styles.actor}>{fold.actor.name}</span>
            {agent ? <span className={styles.srOnly}>, an agent,</span> : null} · {foldSummary(fold)}
          </p>
          {single?.status ? <span className={styles.foldStatus}>{status(single)}</span> : null}
          <time className={styles.time} dateTime={new Date(fold.latest).toISOString()}>
            <span className={styles.srOnly}>latest </span>
            {clock(fold.latest)}
          </time>
          <Button
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconStart={isOpen ? "ChevronUp" : "ChevronDown"}
            ariaLabel={foldToggleLabel(fold, isOpen)}
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => toggle(fold.actor.id)}
          />
        </div>
        <ol id={panelId} className={styles.foldRows} hidden={!isOpen}>
          {isOpen ? fold.events.map(renderFoldRow) : null}
        </ol>
      </li>
    );
  }

  const needsId = `${uid}-needs`;
  const restId = `${uid}-rest`;
  return (
    <div className={styles.days}>
      {needs.length ? (
        <section className={styles.day} aria-labelledby={needsId}>
          <GroupTitle id={needsId} label="Needs you" count={needs.length} />
          <ol className={cx(styles.list, styles.needList)}>{needs.map(renderNeed)}</ol>
        </section>
      ) : null}
      {folds.length ? (
        <section className={styles.day} aria-labelledby={restId}>
          <GroupTitle id={restId} label={needs.length ? "Everything else" : "Everyone"} count={events.length - needs.length} />
          <ol className={cx(styles.list, styles.foldList)}>{folds.map(renderFold)}</ol>
        </section>
      ) : null}
    </div>
  );
}
