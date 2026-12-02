"use client";

import { useState } from "react";
import { DateTimePicker, Field } from "agentic-ds-kit";
import type { DateTimeValue } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocNotes } from "./DocNotes";
import { DocTabList } from "./DocTabList";

/** Room under the field so the open panel shows in full. */
const OVERLAY_CANVAS = { minHeight: "36rem", alignItems: "start", overflow: "visible" } as const;
const FILL = { maxWidth: "20rem" } as const;

export function DateTimePickerDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [value, setValue] = useState<DateTimeValue>({ date: "2026-11-06", time: "09:30" });

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>DateTimePicker</h2>
        <p className={styles.lede}>
          One field for a day and a time. The dialog has the shared header with Close, and keeps the
          month grid and the time together until Done, Close or Escape.
        </p>
      </header>
      <section className={styles.master} aria-labelledby="datetimepicker-master">
        <div className={styles.masterHeader}>
          <h2 id="datetimepicker-master" className={styles.masterTitle}>Master</h2>
          <p className={styles.masterSummary}>A day only is DatePicker. A time only is TimePicker. A range of days is DateRangePicker.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>
        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={`${styles.canvas} ${styles.canvasMenu}`}>
                <div className={styles.previewFill} style={FILL}>
                  <Field label="Starts" htmlFor="starts">
                    <DateTimePicker id="starts" value={value} onValueChange={setValue} />
                  </Field>
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>value is a date in YYYY-MM-DD and a time in HH:mm. Done closes the dialog. Escape does too, and returns focus to the field.</p>
              </div>
              <CodeBlock code={'<Field label="Starts" htmlFor="starts">\n  <DateTimePicker id="starts" value={value} onValueChange={setValue} />\n</Field>'} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Empty</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewFill} style={FILL}>
                  <Field label="Deadline" htmlFor="deadline">
                    <DateTimePicker id="deadline" placeholder="Pick a date and time" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Leave value empty until the person picks a day and a time. The hidden input submits YYYY-MM-DDTHH:mm once both are set.</p>
              </div>
              <CodeBlock code={'<DateTimePicker id="deadline" />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Min and max</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewFill} style={FILL}>
                  <Field label="Call back" htmlFor="callback" hint="Within the next two weeks">
                    <DateTimePicker id="callback" defaultValue={{ date: "2026-11-26", time: "14:30" }} minDate="2026-11-24" maxDate="2026-12-08" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>minDate and maxDate bound the month grid. Days outside are struck through and cannot be picked.</p>
              </div>
              <CodeBlock code={'<DateTimePicker id="callback" minDate="2026-11-24" maxDate="2026-12-08" />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>24-hour clock</h2>
              <div className={styles.exampleCanvas} style={OVERLAY_CANVAS}>
                <div className={styles.previewFill} style={FILL}>
                  <Field label="Departs" htmlFor="departs">
                    <DateTimePicker id="departs" hourCycle="24" defaultValue={{ date: "2026-11-18", time: "18:45" }} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>hourCycle 24 drops AM and PM and shows 00 to 23. Use it where people expect a 24-hour clock, such as schedules and most of Europe; keep the default 12 elsewhere.</p>
              </div>
              <CodeBlock code={'<DateTimePicker id="departs" hourCycle="24" defaultValue={{ date: "2026-11-18", time: "18:45" }} />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack} style={FILL}>
                  <Field label="Starts, small" htmlFor="starts-size-sm">
                    <DateTimePicker id="starts-size-sm" size="sm" defaultValue={{ date: "2026-11-06", time: "09:30" }} />
                  </Field>
                  <Field label="Starts, medium" htmlFor="starts-size-md">
                    <DateTimePicker id="starts-size-md" size="md" defaultValue={{ date: "2026-11-06", time: "09:30" }} />
                  </Field>
                  <Field label="Starts, large" htmlFor="starts-size-lg">
                    <DateTimePicker id="starts-size-lg" size="lg" defaultValue={{ date: "2026-11-06", time: "09:30" }} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Use sm in filter rows and dense panels, where the time list in the dialog is small too. Use md in most forms and lg beside large Inputs and Buttons.</p>
              </div>
              <CodeBlock code={'<DateTimePicker id="starts-sm" size="sm" defaultValue={{ date: "2026-11-06", time: "09:30" }} />\n<DateTimePicker id="starts-md" size="md" defaultValue={{ date: "2026-11-06", time: "09:30" }} />\n<DateTimePicker id="starts-lg" size="lg" defaultValue={{ date: "2026-11-06", time: "09:30" }} />'} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
