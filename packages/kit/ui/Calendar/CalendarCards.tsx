import { AlignLeft, Clock } from "lucide-react";
import { DatePicker } from "../DatePicker";
import { Field } from "../Field";
import { Input } from "../Input";
import { Select } from "../Select";
import { Switch } from "../Switch";
import { Textarea } from "../Textarea";
import type { CalendarSource, CalendarTone } from "./Calendar.types";
import { timeOptions, toneClass, TONES, type EventDraft } from "./calendarModel";
import styles from "./Calendar.module.css";
import { useKitLabels } from "../shared/labels";

/** The Calendars list in the toolbar Popover: a swatch and a Switch per source. A toggle applies at once. */
export function CalendarsList({
  calendars,
  hidden,
  onToggle,
}: {
  calendars: CalendarSource[];
  hidden: Set<string>;
  onToggle: (id: string, shown: boolean) => void;
}) {
  return (
    <ul className={styles.sources}>
      {calendars.map((calendar, index) => {
        const tone = calendar.tone ?? TONES[index % TONES.length];
        return (
          <li key={calendar.id} className={styles.source}>
            <span className={`${styles.sourceSwatch} ${styles[toneClass(tone)]}`} aria-hidden />
            <Switch
              id={`calendar-source-${calendar.id}`}
              label={calendar.name}
              checked={!hidden.has(calendar.id)}
              onChange={(shown) => onToggle(calendar.id, shown)}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** Read-only details in the event card: when, which calendar, and the note. */
export function EventDetails({
  when,
  source,
  tone,
  note,
}: {
  when: string;
  source?: string;
  tone: CalendarTone;
  note?: string;
}) {
  return (
    <div className={styles.details}>
      <p className={styles.detail}>
        <span className={styles.detailIcon} aria-hidden>
          <Clock size={16} />
        </span>
        <span>{when}</span>
      </p>
      {source ? (
        <p className={styles.detail}>
          <span className={styles.detailIcon} aria-hidden>
            <span className={`${styles.detailSwatch} ${styles[toneClass(tone)]}`} />
          </span>
          <span>{source}</span>
        </p>
      ) : null}
      {note ? (
        <p className={styles.detail}>
          <span className={styles.detailIcon} aria-hidden>
            <AlignLeft size={16} />
          </span>
          <span className={styles.detailNote}>{note}</span>
        </p>
      ) : null}
    </div>
  );
}

/** The small New event card: a title box and the time. Enter saves; Escape discards (Popover). */
export function QuickCreate({
  inputId,
  title,
  when,
  onTitle,
  onSave,
}: {
  inputId: string;
  title: string;
  when: string;
  onTitle: (value: string) => void;
  onSave: () => void;
}) {
  return (
    <div className={styles.quick}>
      <Input
        id={inputId}
       
        ariaLabel="Title"
        value={title}
        onChange={onTitle}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          onSave();
        }}
      />
      <p className={styles.detail}>
        <span className={styles.detailIcon} aria-hidden>
          <Clock size={16} />
        </span>
        <span>{when}</span>
      </p>
    </div>
  );
}

/** The full event form, shown in the same card by More options and by Edit. */
export function EventForm({
  formId,
  draft,
  errors,
  calendars,
  onEdit,
  onStartDate,
  onStartTime,
}: {
  formId: string;
  draft: EventDraft;
  errors: { title?: string; end?: string };
  calendars: CalendarSource[];
  onEdit: (patch: Partial<EventDraft>) => void;
  onStartDate: (value: string) => void;
  onStartTime: (value: string) => void;
}) {
  const labels = useKitLabels();
  const ids = {
    calendar: `${formId}-calendar`,
    title: `${formId}-title`,
    allDay: `${formId}-all-day`,
    start: `${formId}-start`,
    startTime: `${formId}-start-time`,
    end: `${formId}-end`,
    endTime: `${formId}-end-time`,
    note: `${formId}-note`,
  };

  return (
    <div className={styles.form}>
      {calendars.length > 0 ? (
        <Field label="Calendar" htmlFor={ids.calendar}>
          <Select
            id={ids.calendar}
            options={calendars.map((calendar) => ({ value: calendar.id, label: calendar.name }))}
            value={draft.calendar}
            onChange={(value) => onEdit({ calendar: typeof value === "string" ? value : "" })}
          />
        </Field>
      ) : null}
      <Field label="Title" htmlFor={ids.title} error={errors.title}>
        <Input id={ids.title} value={draft.title} onChange={(value) => onEdit({ title: value })} />
      </Field>
      <Switch id={ids.allDay} label={labels.allDay} checked={draft.allDay} onChange={(value) => onEdit({ allDay: value })} />
      <div className={styles.pair}>
        <Field label="Start" htmlFor={ids.start}>
          <DatePicker id={ids.start} value={draft.startDate} onValueChange={onStartDate} />
        </Field>
        {draft.allDay ? null : (
          <Field label="Start time" htmlFor={ids.startTime}>
            <Select
              id={ids.startTime}
                options={timeOptions(draft.startTime)}
              value={draft.startTime}
              onChange={(value) => {
                if (typeof value === "string") onStartTime(value);
              }}
            />
          </Field>
        )}
      </div>
      <div className={styles.pair}>
        <Field label="End" htmlFor={ids.end} error={draft.allDay ? errors.end : undefined}>
          <DatePicker id={ids.end} value={draft.endDate} onValueChange={(value) => onEdit({ endDate: value })} />
        </Field>
        {draft.allDay ? null : (
          <Field label="End time" htmlFor={ids.endTime} error={errors.end}>
            <Select
              id={ids.endTime}
                options={timeOptions(draft.endTime)}
              value={draft.endTime}
              onChange={(value) => {
                if (typeof value === "string") onEdit({ endTime: value });
              }}
            />
          </Field>
        )}
      </div>
      <Field label="Note" htmlFor={ids.note}>
        <Textarea id={ids.note} rows={3} value={draft.note} onChange={(value) => onEdit({ note: value })} />
      </Field>
    </div>
  );
}
