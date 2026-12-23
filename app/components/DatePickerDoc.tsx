"use client";

import { useState } from "react";
import { DatePicker } from "agentic-ds-kit";
import { Field } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MASTER_DEFAULT = "2026-08-29";
/** Weekends off, for the unavailable-days example. */
function isWeekend(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  return weekday === 0 || weekday === 6;
}
const OVERLAY_CANVAS = { minHeight: "28rem", overflow: "visible" } as const;

function masterCode(value: string) {
  return [
    "<DatePicker",
    '  id="start-date"',
    '  size="md"',
    `  value="${value}"`,
    "  onValueChange={(date) => setDate(date)}",
    "/>",
  ].join("\n");
}

export function DatePickerDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [value, setValue] = useState(MASTER_DEFAULT);
  const [fieldValue, setFieldValue] = useState(MASTER_DEFAULT);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>DatePicker</h2>
        <p className={styles.lede}>
          Form field that opens a month grid to pick one date. Sizes sm, md and lg match Input. Wrap
          with Field. For a range use DateRangePicker. Not a native date input. Not the event
          Calendar.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="datepicker-master">
        <div className={styles.masterHeader}>
          <h2 id="datepicker-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Trigger shows the chosen day in the same font as other fields, with aligned digits. The overlay has the shared header (icon, the
            picked day, Choose date, Close) above the month grid. Today has a bar under the number.
            Escape, Close or a click outside closes it.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={`${styles.canvas} ${styles.canvasMenu}`}>
                <div className={styles.previewRow}>
                  <DatePicker
                    id="datepicker-master"
                    size="md"
                    value={value}
                    onValueChange={setValue}
                  />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use DatePicker in a form. Use Calendar for a schedule of events. Value is
                  YYYY-MM-DD. Do not invent Popover or a native date input. A start and end date
                  is DateRangePicker; mode=&quot;range&quot; is deprecated.
                </p>
              </div>
              <CodeBlock code={masterCode(value)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Empty</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewRow}>
                  <DatePicker id="datepicker-empty" placeholder="Pick a date" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>No value yet. Placeholder stays until a day is chosen.</p>
              </div>
              <CodeBlock code={'<DatePicker id="start-date" placeholder="Pick a date" />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Week start and unavailable days</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewRow}>
                  <Field label="Delivery date" htmlFor="datepicker-weekdays" hint="Weekdays only">
                    <DatePicker id="datepicker-weekdays" defaultValue="2026-08-26" weekStart={1} isDateDisabled={isWeekend} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  weekStart=&#123;1&#125; starts the week on Monday. isDateDisabled turns single days off.
                  They are struck through and read as unavailable, not only faded.
                </p>
              </div>
              <CodeBlock
                code={'<DatePicker id="delivery" weekStart={1} isDateDisabled={(iso) => isWeekend(iso)} />'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Min and max</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewRow}>
                  <DatePicker
                    id="datepicker-bounds"
                    defaultValue="2026-08-29"
                    minDate="2026-08-10"
                    maxDate="2026-09-15"
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  minDate and maxDate bound the overlay month grid. Days outside the window are
                  struck through and cannot be picked.
                </p>
              </div>
              <CodeBlock
                code={'<DatePicker id="start-date" defaultValue="2026-08-29" minDate="2026-08-10" maxDate="2026-09-15" />'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With Field</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewRow}>
                  <Field label="Start date" htmlFor="datepicker-field" hint="YYYY-MM-DD under the hood">
                    <DatePicker
                      id="datepicker-field"
                      value={fieldValue}
                      onValueChange={setFieldValue}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Wrap with kit Field. htmlFor matches DatePicker id.</p>
              </div>
              <CodeBlock
                code={[
                  '<Field label="Start date" htmlFor="start-date">',
                  '  <DatePicker id="start-date" value={date} onValueChange={setDate} />',
                  "</Field>",
                ].join("\n")}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Disabled</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <DatePicker id="datepicker-disabled" defaultValue="2026-08-29" disabled />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Disabled blocks the trigger and the overlay.</p>
              </div>
              <CodeBlock code={'<DatePicker id="start-date" defaultValue="2026-08-29" disabled />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <Field label="Start date, small" htmlFor="datepicker-size-sm">
                    <DatePicker id="datepicker-size-sm" size="sm" defaultValue="2026-08-29" />
                  </Field>
                  <Field label="Start date, medium" htmlFor="datepicker-size-md">
                    <DatePicker id="datepicker-size-md" size="md" defaultValue="2026-08-29" />
                  </Field>
                  <Field label="Start date, large" htmlFor="datepicker-size-lg">
                    <DatePicker id="datepicker-size-lg" size="lg" defaultValue="2026-08-29" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use sm in filter rows and dense tables; its month grid is compact too. Use md in most forms
                  and lg next to large Inputs and Buttons.
                </p>
              </div>
              <CodeBlock
                code={[
                  '<DatePicker id="start-date-sm" size="sm" defaultValue="2026-08-29" />',
                  '<DatePicker id="start-date-md" size="md" defaultValue="2026-08-29" />',
                  '<DatePicker id="start-date-lg" size="lg" defaultValue="2026-08-29" />',
                ].join("\n")}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Error</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewRow}>
                  <Field label="Due date" htmlFor="datepicker-error" error="Choose a date in range">
                    <DatePicker id="datepicker-error" error />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>error on DatePicker plus Field error text. Same as Input.</p>
              </div>
              <CodeBlock
                code={[
                  '<Field label="Due date" htmlFor="due-date" error="Choose a date in range">',
                  '  <DatePicker id="due-date" error />',
                  "</Field>",
                ].join("\n")}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
