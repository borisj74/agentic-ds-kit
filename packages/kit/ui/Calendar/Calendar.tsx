"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { Kbd } from "../Kbd";
import { Popover } from "../Popover";
import { Tabs } from "../Tabs";
import { Tooltip } from "../Tooltip";
import { CalendarsList, EventDetails, EventForm, QuickCreate } from "./CalendarCards";
import { CalendarViews, DRAFT_ID } from "./CalendarViews";
import type { CalendarEvent, CalendarProps, CalendarView } from "./Calendar.types";
import {
  addDays,
  addMinutes,
  addMonths,
  ALL_VIEWS,
  cardWhen,
  dayOf,
  draftFrom,
  draftRange,
  longDate,
  monthTitle,
  parseStamp,
  PLACEHOLDER_DAY,
  placeEvent,
  rangeTitle,
  toISO,
  toStamp,
  VIEW_LABELS,
  weekOf,
  type EventDraft,
  type PlacedEvent,
} from "./calendarModel";
import { cx } from "../shared/cx";
import styles from "./Calendar.module.css";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";

export type {
  CalendarEvent,
  CalendarProps,
  CalendarSource,
  CalendarTone,
  CalendarView,
  CalendarWeekStart,
} from "./Calendar.types";

const subscribeNow = (tick: () => void) => {
  const timer = window.setInterval(tick, 30000);
  return () => window.clearInterval(timer);
};

const useNow = () => {
  const minute = useSyncExternalStore(subscribeNow, () => Math.floor(Date.now() / 60000), () => null);
  return minute === null ? null : new Date(minute * 60000);
};


/** The one open card: an event's (keyed by event id + day) or the New event draft's. */
type Card =
  | { kind: "event"; key: string; id: string; mode: "view" | "confirm" | "form" }
  | { kind: "new"; mode: "quick" | "form"; anchored: boolean };

export function Calendar({
  label = "Calendar",
  events: eventsProp,
  defaultEvents,
  onEventsChange,
  onEventClick,
  calendars = [],
  view: viewProp,
  defaultView = "month",
  onViewChange,
  views = ALL_VIEWS,
  date: dateProp,
  defaultDate,
  onDateChange,
  weekStart = "sunday",
  startHour = 7,
  readOnly = false,
  headingLevel = 2,
  className,
  ref,
  ...rest
}: CalendarProps) {
  const labels = useKitLabels();
  const TitleTag = headingLevel === 3 ? "h3" : headingLevel === 4 ? "h4" : "h2";
  const titleId = useId();
  const formId = useId();
  const now = useNow();
  const [viewState, setViewState] = useState<CalendarView>(defaultView);
  const [dateState, setDateState] = useState<string | null>(defaultDate ?? null);
  const [eventsState, setEventsState] = useState<CalendarEvent[]>(defaultEvents ?? []);
  const [hidden, setHidden] = useState(() => new Set(calendars.filter((calendar) => calendar.hidden).map((calendar) => calendar.id)));
  const [calendarsOpen, setCalendarsOpen] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [errors, setErrors] = useState<{ title?: string; end?: string }>({});
  const rootRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const focusDay = useRef(false);
  // Where focus goes back to when a New event card is discarded, and the event to focus after a save.
  const returnFocus = useRef<HTMLElement | null>(null);
  const focusEvent = useRef<string | null>(null);
  // True when a press began while a card was open: that press only closes the card.
  const armed = useRef(false);
  const lastMode = useRef<string | null>(null);
  // Under 32.5rem (the narrow Week width in the CSS) a card has no room beside a full-width event.
  const [narrow, setNarrow] = useState(false);

  const offered = views.length ? views : ALL_VIEWS;
  const view = offered.includes(viewProp ?? viewState) ? (viewProp ?? viewState) : offered[0];
  const date = dateProp ?? dateState ?? (now ? toISO(now) : "");
  const events = eventsProp ?? eventsState;
  const pending = !date;
  const focus = parseStamp(date) ?? PLACEHOLDER_DAY;
  const today = now ? dayOf(now) : null;

  const setView = (next: CalendarView) => {
    if (viewProp === undefined) setViewState(next);
    onViewChange?.(next);
  };
  const setDate = (next: Date) => {
    const iso = toISO(next);
    if (dateProp === undefined) setDateState(iso);
    onDateChange?.(iso);
  };
  const commit = (next: CalendarEvent[]) => {
    if (eventsProp === undefined) setEventsState(next);
    onEventsChange?.(next);
  };

  const placed = events
    .filter((event) => !event.calendar || !hidden.has(event.calendar))
    .map((event) => placeEvent(event, calendars))
    .filter((item): item is PlacedEvent => Boolean(item));

  const draftPlaced =
    card?.kind === "new" && draft
      ? placeEvent(
          {
            id: DRAFT_ID,
            title: draft.title.trim() || labels.newEvent,
            start: draft.allDay ? draft.startDate : `${draft.startDate}T${draft.startTime}`,
            end: draft.allDay ? draft.endDate : `${draft.endDate}T${draft.endTime}`,
            ...(draft.allDay ? { allDay: true } : {}),
            ...(draft.calendar ? { calendar: draft.calendar } : {}),
          },
          calendars,
        )
      : null;

  const week = weekOf(focus, weekStart);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const title = view === "month" ? monthTitle(focus) : view === "day" ? longDate(focus) : rangeTitle(weekDays[0], weekDays[6]);
  const unit = view === "month" ? "month" : view === "day" ? "day" : "week";
  const step = (delta: number) => setDate(view === "month" ? addMonths(focus, delta) : addDays(focus, delta * (view === "day" ? 1 : 7)));
  const openDay = (day: Date) => {
    setDate(day);
    if (offered.includes("day")) setView("day");
  };

  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = (node.scrollHeight / 24) * Math.max(Math.min(startHour, 23) - 0.25, 0);
  }, [view, startHour]);

  useLayoutEffect(() => {
    if (!focusDay.current) return;
    focusDay.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus();
  }, [date]);

  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < rem * 32.5));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // After a card closes: focus the saved event, or go back to where a discarded New event started.
  useLayoutEffect(() => {
    if (card) return;
    const id = focusEvent.current;
    focusEvent.current = null;
    if (id) {
      const button = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-event-id]") ?? []).find(
        (node) => node.dataset.eventId === id,
      );
      if (button) {
        button.focus();
        returnFocus.current = null;
        return;
      }
    }
    const back = returnFocus.current;
    returnFocus.current = null;
    const active = document.activeElement;
    if (back?.isConnected && (!active || active === document.body || !active.isConnected)) back.focus();
  }, [card, events]);

  // Inside an open card, moving between view, confirm and form puts focus on the step's own control.
  useLayoutEffect(() => {
    const mode = card ? `${card.kind}:${card.mode}` : null;
    const previous = lastMode.current;
    lastMode.current = mode;
    if (!mode || !previous || previous === mode) return;
    const target =
      card?.mode === "form"
        ? `${formId}-title`
        : card?.mode === "confirm"
          ? `${formId}-keep`
          : card?.mode === "view" && previous.endsWith(":confirm")
            ? `${formId}-delete`
            : null;
    if (target) document.getElementById(target)?.focus();
  }, [card, formId]);

  const firstShownCalendar = () => (calendars.find((calendar) => !hidden.has(calendar.id)) ?? calendars[0])?.id ?? "";

  /** Starts a New event. via "pointer" or "key" draws the draft in the grid as the card's anchor; none anchors it on the toolbar button. */
  const openCreate = (day: Date, hour?: number, allDay = false, via?: "pointer" | "key") => {
    if (readOnly) return;
    if (via === "pointer" && armed.current) {
      armed.current = false;
      return;
    }
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(hour ?? 9), ((hour ?? 9) % 1) * 60);
    const end = addMinutes(start, 60);
    const active = document.activeElement;
    returnFocus.current = active instanceof HTMLElement && rootRef.current?.contains(active) ? active : null;
    setDraft({
      title: "",
      calendar: firstShownCalendar(),
      allDay,
      note: "",
      startDate: toISO(start),
      startTime: toStamp(start).slice(11),
      endDate: toISO(allDay ? start : end),
      endTime: toStamp(end).slice(11),
    });
    setErrors({});
    setCard({ kind: "new", mode: "quick", anchored: via !== undefined && view !== "list" });
  };

  const openEvent = (item: PlacedEvent, key: string) => {
    onEventClick?.(item.ev);
    returnFocus.current = null;
    setDraft(null);
    setErrors({});
    setCard({ kind: "event", key, id: item.ev.id, mode: "view" });
  };

  const closeCard = () => {
    setCard(null);
    setDraft(null);
    setErrors({});
  };

  const edit = (patch: Partial<EventDraft>) => setDraft((current) => (current ? { ...current, ...patch } : current));

  const save = () => {
    if (!draft) return;
    const range = draftRange(draft);
    const next: { title?: string; end?: string } = {};
    if (!draft.title.trim()) next.title = "Enter an event name.";
    if (!range || range.end <= range.start) next.end = "End must be after the start.";
    setErrors(next);
    if (next.title || next.end || !range) return;
    const { start } = range;
    const end = draft.allDay ? addDays(range.end, -1) : range.end;
    const event: CalendarEvent = {
      id: draft.id ?? `event-${Date.now().toString(36)}`,
      title: draft.title.trim(),
      start: draft.allDay ? toISO(start) : toStamp(start),
      end: draft.allDay ? toISO(end) : toStamp(end),
      ...(draft.allDay ? { allDay: true } : {}),
      ...(draft.calendar ? { calendar: draft.calendar } : {}),
      ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
    };
    const previous = draft.id ? events.find((item) => item.id === draft.id) : undefined;
    if (previous?.tone) event.tone = previous.tone;
    commit(draft.id ? events.map((item) => (item.id === draft.id ? event : item)) : [...events, event]);
    focusEvent.current = event.id;
    closeCard();
  };

  /** Enter in the small New event card: an empty title discards, like Escape. */
  const quickSave = () => {
    if (!draft?.title.trim()) closeCard();
    else save();
  };

  const remove = (id: string) => {
    commit(events.filter((item) => item.id !== id));
    closeCard();
  };

  const setStartDate = (value: string) => edit({ startDate: value, ...(draft && value > draft.endDate ? { endDate: value } : {}) });
  const setStartTime = (value: string) => {
    if (!draft) return;
    const start = parseStamp(`${draft.startDate}T${value}`);
    const end = parseStamp(`${draft.endDate}T${draft.endTime}`);
    edit(
      start && end && end <= start
        ? { startTime: value, endDate: toISO(addMinutes(start, 60)), endTime: toStamp(addMinutes(start, 60)).slice(11) }
        : { startTime: value },
    );
  };

  const onMonthKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).dataset.date === undefined) return;
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      Home: () => weekOf(focus, weekStart),
      End: () => addDays(weekOf(focus, weekStart), 6),
      PageUp: () => addMonths(focus, -1),
      PageDown: () => addMonths(focus, 1),
    };
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (readOnly) openDay(focus);
      else openCreate(focus, undefined, true, "key");
      return;
    }
    if (!moves[event.key]) return;
    event.preventDefault();
    focusDay.current = true;
    setDate(moves[event.key]());
  };

  const form = draft ? (
    <EventForm
      formId={formId}
      draft={draft}
      errors={errors}
      calendars={calendars}
      onEdit={edit}
      onStartDate={setStartDate}
      onStartTime={setStartTime}
    />
  ) : null;

  const formFooter = (onCancel: () => void) => (
    <>
      <Button appearance="outline" mode="neutral" size="sm" onClick={onCancel}>
        Cancel
      </Button>
      <Button appearance="solid" mode="primary" size="sm" onClick={save}>
        Save
      </Button>
    </>
  );

  /** Popover props for the New event card, from the grid draft or the toolbar button. */
  const newCard = () => {
    if (card?.kind !== "new" || !draft) return { label: labels.newEvent, children: null };
    if (card.mode === "form") {
      return { label: labels.newEvent, title: labels.newEvent, footer: formFooter(closeCard), children: form };
    }
    const range = draftRange(draft);
    return {
      label: labels.newEvent,
      footerStart: (
        <span className={styles.hints}>
          <span className={styles.hint}>
            <Kbd size="sm">Enter</Kbd> {labels.kbdSave}
          </span>
          <span className={styles.hint}>
            <Kbd size="sm">Esc</Kbd> {labels.kbdDiscard}
          </span>
        </span>
      ),
      footer: (
        <Button appearance="ghost" mode="neutral" size="sm" onClick={() => setCard({ ...card, mode: "form" })}>
          {labels.moreOptions}
        </Button>
      ),
      children: (
        <QuickCreate
          inputId={`${formId}-quick`}
          title={draft.title}
          when={range ? cardWhen(range.start, range.end, draft.allDay, labels.allDay) : ""}
          onTitle={(value) => edit({ title: value })}
          onSave={quickSave}
        />
      ),
    };
  };

  /** Popover props for an event's card: details, the inline delete confirm, or the edit form. */
  const eventCard = (item: PlacedEvent) => {
    if (card?.kind !== "event") return { label: item.ev.title, children: null };
    if (card.mode === "form") {
      return {
        label: item.ev.title,
        title: "Edit event",
        footer: formFooter(() => {
          focusEvent.current = item.ev.id;
          closeCard();
        }),
        children: form,
      };
    }
    const details = (
      <EventDetails
        when={cardWhen(item.start, item.end, Boolean(item.ev.allDay), labels.allDay)}
        source={item.source}
        tone={item.tone}
        note={item.ev.note}
      />
    );
    if (readOnly) return { label: item.ev.title, title: item.ev.title, eyebrow: item.source, children: details };
    if (card.mode === "confirm") {
      return {
        label: item.ev.title,
        title: item.ev.title,
        eyebrow: item.source,
        footerStart: <span className={styles.confirm}>{labels.deleteEventConfirm(item.ev.title)}</span>,
        footer: (
          <>
            <Button appearance="ghost" mode="danger" size="sm" onClick={() => remove(item.ev.id)}>
              Delete
            </Button>
            <Button id={`${formId}-keep`} appearance="outline" mode="neutral" size="sm" onClick={() => setCard({ ...card, mode: "view" })}>
              {labels.keep}
            </Button>
          </>
        ),
        children: details,
      };
    }
    return {
      label: item.ev.title,
      title: item.ev.title,
      eyebrow: item.source,
      footer: (
        <>
          <Button
            appearance="outline"
            mode="neutral"
            size="sm"
            onClick={() => {
              setDraft(draftFrom(item));
              setErrors({});
              setCard({ ...card, mode: "form" });
            }}
          >
            {labels.edit}
          </Button>
          <Button id={`${formId}-delete`} appearance="ghost" mode="danger" size="sm" onClick={() => setCard({ ...card, mode: "confirm" })}>
            Delete
          </Button>
        </>
      ),
      children: details,
    };
  };

  /** Wraps an event button (or the grid draft) in its card. Only the open card renders its content. */
  // Select and DatePicker portal their lists, so a pick there reads as a click outside the card.
  // While one of them is open in the card, that click only closes the list.
  const menuOpenInCard = () => document.querySelector(`.${styles.card} [aria-expanded="true"]`) !== null;

  const anchor = (key: string, item: PlacedEvent, button: ReactElement): ReactNode => {
    const isDraft = item.ev.id === DRAFT_ID;
    const open = isDraft ? card?.kind === "new" && card.anchored : card?.kind === "event" && card.key === key;
    const props = open ? (isDraft ? newCard() : eventCard(item)) : { label: isDraft ? labels.newEvent : item.ev.title, children: null };
    return (
      <Popover
        {...props}
        trigger={button}
        placement={view === "month" || (view === "week" && !narrow) ? "right" : "bottom"}
        className={styles.card}
        open={open}
        onOpenChange={(next) => {
          if (!next && menuOpenInCard()) return;
          if (isDraft) {
            if (!next) closeCard();
          } else if (next) {
            openEvent(item, key);
          } else if (card?.kind === "event" && card.key === key) {
            closeCard();
          }
        }}
      />
    );
  };

  const year = focus.getFullYear();
  const months = Array.from({ length: 12 }, (_, month) => new Date(year, month, 1));

  const iconButton = (name: string, icon: string, onClick: () => void) => (
    <Tooltip content={name}>
      <Button appearance="ghost" mode="neutral" size="sm" iconStart={icon} ariaLabel={name} onClick={onClick} />
    </Tooltip>
  );

  const toolbarCardOpen = card?.kind === "new" && !card.anchored;

  return (
    <div
      {...rest} {...nisthaAttr("calendar", rest)}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      className={cx(styles.calendar, pending && styles.pending, className)}
      role="region"
      aria-label={label}
      onPointerDownCapture={() => {
        armed.current = card !== null;
      }}
    >
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <TitleTag id={titleId} className={styles.title} aria-live="polite">
            {title}
          </TitleTag>
          <Tooltip content="Choose month">
          <DropdownMenu
            ariaLabel={labels.chooseMonth}
            trigger=""
            appearance="ghost" mode="neutral"
            size="sm"
            iconEnd="ChevronDown"
            groups={[
              {
                items: months.map((month) => ({
                  id: toISO(month),
                  label: monthTitle(month),
                  selected: month.getMonth() === focus.getMonth(),
                })),
              },
            ]}
            onSelect={(id) => {
              const next = parseStamp(id);
              if (next) setDate(addMonths(focus, next.getMonth() - focus.getMonth()));
            }}
          />
          </Tooltip>
        </div>
        <div className={styles.toolbar}>
          <div className={styles.tools}>
            {readOnly ? null : (
              <Tooltip content={labels.newEvent} disabled={toolbarCardOpen}>
                <Popover
                  {...(toolbarCardOpen ? newCard() : { label: labels.newEvent, children: null })}
                  trigger={<Button appearance="ghost" mode="neutral" size="sm" iconStart="Plus" ariaLabel={labels.newEvent} />}
                  className={styles.card}
                  open={toolbarCardOpen}
                  onOpenChange={(next) => {
                    if (next) openCreate(focus);
                    else if (toolbarCardOpen && !menuOpenInCard()) closeCard();
                  }}
                />
              </Tooltip>
            )}
            {iconButton(`Previous ${unit}`, "ChevronLeft", () => step(-1))}
            {iconButton(`Next ${unit}`, "ChevronRight", () => step(1))}
            <Button appearance="outline" mode="neutral" size="sm" onClick={() => today && setDate(today)}>
              Today
            </Button>
            {calendars.length > 0 ? (
              <Popover
                label="Calendars"
                title="Calendars"
                open={calendarsOpen}
                onOpenChange={setCalendarsOpen}
                trigger={
                  <Button appearance="outline" mode="neutral" size="sm">
                    Calendars
                  </Button>
                }
              >
                <CalendarsList
                  calendars={calendars}
                  hidden={hidden}
                  onToggle={(id, shown) => {
                    setHidden((current) => {
                      const next = new Set(current);
                      if (shown) next.delete(id);
                      else next.add(id);
                      return next;
                    });
                  }}
                />
              </Popover>
            ) : null}
          </div>
          {offered.length > 1 ? (
            <Tabs
              size="sm"
              variant="line"
              ariaLabel={labels.calendarView}
              value={view}
              onChange={(id) => setView(id as CalendarView)}
              items={offered.map((item) => ({ id: item, label: VIEW_LABELS[item] }))}
            />
          ) : null}
        </div>
      </div>
      <div className={styles.body}>
        <CalendarViews
          view={view}
          views={offered}
          date={date}
          focus={focus}
          today={today}
          now={now}
          weekStart={weekStart}
          readOnly={readOnly}
          placed={placed}
          draft={draftPlaced}
          draftAnchored={card?.kind === "new" && card.anchored}
          gridRef={gridRef}
          scrollRef={scrollRef}
          setDate={setDate}
          openDay={openDay}
          openCreate={openCreate}
          anchor={anchor}
          onMonthKey={onMonthKey}
        />
      </div>
    </div>
  );
}
