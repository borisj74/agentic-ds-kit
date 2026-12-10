import type { CSSProperties, KeyboardEvent, MouseEvent, ReactElement, ReactNode, RefObject } from "react";
import { Empty } from "../Empty";
import { Button } from "../Button";
import { SegmentedControl } from "../SegmentedControl";
import type { CalendarView, CalendarWeekStart } from "./Calendar.types";
import {
  addDays,
  coversDay,
  eventName,
  fmt,
  hoursOf,
  layoutDay,
  longDate,
  MONTH_LINES,
  sameDay,
  shortTime,
  timeText,
  toISO,
  toneClass,
  weekOf,
  type PlacedEvent,
} from "./calendarModel";
import styles from "./Calendar.module.css";
import { useKitLabels } from "../shared/labels";

/** Id of the draft New event while its card is open. */
export const DRAFT_ID = "__calendar-draft";

export interface CalendarViewsProps {
  view: CalendarView;
  views: CalendarView[];
  date: string;
  focus: Date;
  today: Date | null;
  now: Date | null;
  weekStart: CalendarWeekStart;
  readOnly: boolean;
  placed: PlacedEvent[];
  /** The draft New event, drawn in the grid while its card is open. */
  draft: PlacedEvent | null;
  /** True when the grid's draft block anchors the card (else the toolbar button does). */
  draftAnchored: boolean;
  gridRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  setDate: (date: Date) => void;
  openDay: (date: Date) => void;
  openCreate: (day: Date, hour?: number, allDay?: boolean, via?: "pointer" | "key") => void;
  /** Wraps an event (or the draft) button in its card Popover. key is event id + day. */
  anchor: (key: string, placed: PlacedEvent, button: ReactElement) => ReactNode;
  onMonthKey: (event: KeyboardEvent<HTMLDivElement>) => void;
}

const eventKey = (placed: PlacedEvent, day: Date) => `${placed.ev.id}|${toISO(day)}`;

function eventsOn(placed: PlacedEvent[], day: Date) {
  return placed.filter((item) => coversDay(item, day)).sort((a, b) => {
    return Number(!!b.ev.allDay) - Number(!!a.ev.allDay) || +a.start - +b.start || +b.end - +a.end;
  });
}

/** The draft shows on its first day only. */
const draftOn = (draft: PlacedEvent | null, day: Date) => (draft && sameDay(draft.start, day) ? draft : null);

function EventChip({
  placed,
  day,
  kind,
  props,
}: {
  placed: PlacedEvent;
  day: Date;
  kind: "pill" | "item";
  props: CalendarViewsProps;
}) {
  const starts = sameDay(placed.start, day);
  const last = placed.ev.allDay ? addDays(placed.end, -1) : placed.end;
  const ends = sameDay(last, day) || (!placed.ev.allDay && +placed.end === +addDays(day, 1));
  const isDraft = placed.ev.id === DRAFT_ID;
  const button = (
    <button
      type="button"
      data-event-id={isDraft ? undefined : placed.ev.id}
      className={[
        kind === "pill" ? styles.pill : styles.item,
        styles[toneClass(placed.tone)],
        isDraft ? styles.draft : "",
        !starts ? styles.continues : "",
        !ends ? styles.carries : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={eventName(placed)}
      {...(isDraft && !props.draftAnchored ? { "aria-hidden": true, tabIndex: -1 } : {})}
    >
      {kind === "item" ? <span className={styles.dot} aria-hidden /> : null}
      {kind === "item" ? <span className={styles.itemTime}>{starts ? shortTime(placed.start) : "…"}</span> : null}
      <span className={styles.chipTitle}>{placed.ev.title}</span>
    </button>
  );
  return isDraft && !props.draftAnchored ? button : <>{props.anchor(eventKey(placed, day), placed, button)}</>;
}

function MonthView({ gridRef, onMonthKey, ...props }: CalendarViewsProps) {
  const labels = useKitLabels();
  const all = { ...props, gridRef, onMonthKey };
  const first = new Date(props.focus.getFullYear(), props.focus.getMonth(), 1);
  const start = weekOf(first, props.weekStart);
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  );

  return (
    <div
      ref={gridRef}
      className={styles.month}
      role="grid"
      aria-label={labels.month}
      onKeyDown={onMonthKey}
    >
      <div role="row" className={styles.weekdays}>
        {weeks[0].map((day) => (
          <div key={toISO(day)} role="columnheader" className={styles.weekday}>
            {fmt(day, { weekday: "short" })}
          </div>
        ))}
      </div>
      {weeks.map((row) => (
        <div key={toISO(row[0])} role="row" className={styles.monthRow}>
          {row.map((day) => {
            const iso = toISO(day);
            const list = eventsOn(props.placed, day);
            const draft = draftOn(props.draft, day);
            const lines = draft ? MONTH_LINES - 1 : MONTH_LINES;
            const shown = list.length > lines ? list.slice(0, lines - 1) : list;
            const more = list.length - shown.length;
            const isToday = Boolean(props.today && sameDay(day, props.today));
            const pick = (event: MouseEvent<HTMLDivElement>) => {
              if ((event.target as HTMLElement).closest("button")) return;
              props.setDate(day);
              props.openCreate(day, undefined, true, "pointer");
            };
            return (
              <div
                key={iso}
                role="gridcell"
                tabIndex={iso === props.date ? 0 : -1}
                data-date={iso}
                aria-label={`${longDate(day)}, ${list.length ? `${list.length} event${list.length === 1 ? "" : "s"}` : "no events"}`}
                className={[
                  styles.day,
                  day.getMonth() !== props.focus.getMonth() ? styles.outside : "",
                  props.readOnly ? "" : styles.canAdd,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={pick}
              >
                <button
                  type="button"
                  className={`${styles.dayNumber} ${isToday ? styles.today : ""}`}
                  onClick={() => props.openDay(day)}
                >
                  {day.getDate()}
                </button>
                <div className={styles.dayEvents}>
                  {shown.map((item) => (
                    <EventChip key={item.ev.id} placed={item} day={day} kind={item.ev.allDay ? "pill" : "item"} props={all} />
                  ))}
                  {draft ? <EventChip placed={draft} day={day} kind={draft.ev.allDay ? "pill" : "item"} props={all} /> : null}
                  {more > 0 ? (
                    <button
                      type="button"
                      className={styles.more}
                      aria-label={`${more} more on ${longDate(day)}`}
                      onClick={() => props.openDay(day)}
                    >
                      +{more} more
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function TimeBlock({ placed, day, top, len, col, cols, props }: {
  placed: PlacedEvent;
  day: Date;
  top: number;
  len: number;
  col: number;
  cols: number;
  props: CalendarViewsProps;
}) {
  const isDraft = placed.ev.id === DRAFT_ID;
  const button = (
    <button
      type="button"
      data-event-id={isDraft ? undefined : placed.ev.id}
      aria-label={eventName(placed)}
      className={[styles.block, styles[toneClass(placed.tone)], isDraft ? styles.draft : "", len < 0.75 ? styles.blockShort : ""]
        .filter(Boolean)
        .join(" ")}
      {...(isDraft && !props.draftAnchored ? { "aria-hidden": true, tabIndex: -1 } : {})}
    >
      <span className={styles.blockTitle}>{placed.ev.title}</span>
      <span className={styles.blockTime}>
        {sameDay(placed.start, day) ? shortTime(placed.start) : "…"}
        {len < 0.75 ? "" : ` – ${sameDay(placed.end, day) ? shortTime(placed.end) : "…"}`}
      </span>
    </button>
  );
  return (
    <div
      className={styles.slot}
      style={
        {
          "--event-len": len,
          top: `calc(var(--calendar-hour) * ${top})`,
          left: `${(col / cols) * 100}%`,
          width: `${100 / cols}%`,
        } as CSSProperties
      }
    >
      {isDraft && !props.draftAnchored ? button : props.anchor(eventKey(placed, day), placed, button)}
    </div>
  );
}

function TimeView({ scrollRef, ...props }: CalendarViewsProps & { days: Date[] }) {
  const labels = useKitLabels();
  const all = { ...props, scrollRef };
  const isWeek = props.days.length > 1;
  const grid = { "--days": props.days.length } as CSSProperties;
  const slot = (day: Date) => (event: MouseEvent<HTMLDivElement>) => {
    if (props.readOnly || (event.target as HTMLElement).closest("button")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    props.openCreate(day, Math.floor(((event.clientY - rect.top) / rect.height) * 48) / 2, false, "pointer");
  };
  const off = (day: Date) => (isWeek && toISO(day) !== props.date ? styles.offFocus : "");
  const focusIsToday = Boolean(props.today && sameDay(props.focus, props.today));

  return (
    <div className={styles.timeWrap}>
      {isWeek ? (
        <div className={styles.dayStrip}>
          <div className={styles.dayStripTrack}>
            <SegmentedControl
              size="sm"
              fullWidth
              ariaLabel={labels.dayOfWeek}
              value={props.date}
              onChange={(value) => {
                const [y, m, d] = value.split("-").map(Number);
                props.setDate(new Date(y, m - 1, d));
              }}
              items={props.days.map((day) => ({ value: toISO(day), label: `${fmt(day, { weekday: "short" })} ${day.getDate()}` }))}
            />
          </div>
        </div>
      ) : null}
      <div className={`${styles.time} ${isWeek ? styles.weekGrid : ""}`} style={grid}>
        {isWeek ? (
          <div className={styles.narrowHead}>
            <span className={styles.narrowDay}>{fmt(props.focus, { weekday: "long", month: "short", day: "numeric" })}</span>
            {focusIsToday ? <span className={styles.todayText}>Today</span> : null}
          </div>
        ) : null}
        <div className={`${styles.timeRow} ${styles.timeHead}`}>
          <div className={styles.gutter} />
          {props.days.map((day) => {
            const isToday = Boolean(props.today && sameDay(day, props.today));
            const text = isWeek ? (
              <>
                <span className={styles.colWeekday}>{fmt(day, { weekday: "short" })}</span>{" "}
                <span className={styles.colDate}>{day.getDate()}</span>
              </>
            ) : (
              fmt(day, { weekday: "long" })
            );
            return (
              <div key={toISO(day)} className={`${styles.colHead} ${isToday ? styles.today : ""} ${off(day)}`}>
                {isWeek && props.views.includes("day") ? (
                  <button type="button" className={styles.colHeadButton} onClick={() => props.openDay(day)}>
                    {text}
                  </button>
                ) : (
                  <span className={styles.colHeadText}>{text}</span>
                )}
              </div>
            );
          })}
        </div>
        <div className={`${styles.timeRow} ${styles.allDay}`}>
          <div className={styles.allDayLabel}>{labels.allDay}</div>
          {props.days.map((day) => {
            const draft = draftOn(props.draft, day);
            return (
              <div
                key={toISO(day)}
                className={`${styles.allDayCell} ${props.readOnly ? "" : styles.canAdd} ${off(day)}`}
                onClick={(event) => {
                  if (!props.readOnly && !(event.target as HTMLElement).closest("button")) props.openCreate(day, undefined, true, "pointer");
                }}
              >
                {eventsOn(props.placed, day)
                  .filter((item) => item.ev.allDay)
                  .map((item) => (
                    <EventChip key={item.ev.id} placed={item} day={day} kind="pill" props={all} />
                  ))}
                {draft?.ev.allDay ? <EventChip placed={draft} day={day} kind="pill" props={all} /> : null}
              </div>
            );
          })}
        </div>
        <div ref={scrollRef} className={styles.scroll}>
          <div className={styles.timeRow}>
            <div className={styles.hours}>
              {Array.from({ length: 24 }, (_, hour) => (
                <div key={hour} className={styles.hour}>
                  {hour > 0 ? `${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}` : ""}
                </div>
              ))}
            </div>
            {props.days.map((day) => {
              const draft = draftOn(props.draft, day);
              const isToday = Boolean(props.today && sameDay(day, props.today));
              return (
                <div
                  key={toISO(day)}
                  className={[styles.col, props.readOnly ? "" : styles.canAdd, isWeek && isToday ? styles.todayCol : "", off(day)]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={slot(day)}
                >
                  {layoutDay(
                    eventsOn(props.placed, day).filter((item) => !item.ev.allDay),
                    day,
                  ).map(({ placed, top, len, col, cols }) => (
                    <TimeBlock key={placed.ev.id} placed={placed} day={day} top={top} len={len} col={col} cols={cols} props={all} />
                  ))}
                  {draft && !draft.ev.allDay
                    ? layoutDay([draft], day).map(({ placed, top, len }) => (
                        <TimeBlock key={DRAFT_ID} placed={placed} day={day} top={top} len={len} col={0} cols={1} props={all} />
                      ))
                    : null}
                  {props.now && sameDay(day, props.now) ? (
                    <div className={styles.now} style={{ top: `calc(var(--calendar-hour) * ${hoursOf(props.now)})` }} />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function ListView(props: CalendarViewsProps & { weekDays: Date[] }) {
  const groups = props.weekDays.map((day) => ({ day, list: eventsOn(props.placed, day) })).filter((group) => group.list.length);
  if (!groups.length) {
    return (
      <div className={styles.listEmpty}>
        <Empty
          title="No events this week"
          description="Nothing is scheduled in this week."
          icon="CalendarDays"
          actions={
            props.readOnly ? undefined : (
              <Button appearance="outline" mode="neutral" size="sm" onClick={() => props.openCreate(props.focus)}>
                New event
              </Button>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {groups.map(({ day, list }) => (
        <section key={toISO(day)}>
          <h3 className={styles.listDay}>{fmt(day, { weekday: "long", month: "long", day: "numeric" })}</h3>
          <ul className={styles.listItems}>
            {list.map((placed) => (
              <li key={placed.ev.id} className={styles.listItem}>
                {props.anchor(
                  eventKey(placed, day),
                  placed,
                  <button type="button" data-event-id={placed.ev.id} className={styles.listRow} aria-label={eventName(placed)}>
                    <span className={`${styles.swatch} ${styles[toneClass(placed.tone)]}`} aria-hidden />
                    <span className={styles.listTime}>
                      {placed.ev.allDay
                        ? "All day"
                        : `${sameDay(placed.start, day) ? timeText(placed.start) : "…"} – ${sameDay(placed.end, day) ? timeText(placed.end) : "…"}`}
                    </span>
                    <span className={styles.listTitle}>{placed.ev.title}</span>
                    {placed.source ? <span className={styles.listSource}>{placed.source}</span> : null}
                  </button>,
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function CalendarViews(props: CalendarViewsProps) {
  const week = weekOf(props.focus, props.weekStart);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  if (props.view === "month") return <MonthView {...props} />;
  if (props.view === "list") return <ListView {...props} weekDays={weekDays} />;
  return <TimeView {...props} days={props.view === "day" ? [props.focus] : weekDays} />;
}
