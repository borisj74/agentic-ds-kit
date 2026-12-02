"use client";

import { useState } from "react";
import { Field } from "agentic-ds-kit";
import { Textarea } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MASTER_CODE = `<Field label="Notes" htmlFor="notes" hint="Keep it under 240 characters">
  <Textarea
    id="notes"
    size="md"
    placeholder="Add a note..."
  />
</Field>`;

export function TextareaDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Textarea</h2>
        <p className={styles.lede}>
          Multi-line text in lg, md, and sm. Field label sits on top or start (left). Not Input.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="textarea-master">
        <div className={styles.masterHeader}>
          <h2 id="textarea-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Medium size, label on top, with a hint. Wrap with Field. Do not add start slots. Variants shows sizes, a start label and an error.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewFill}>
                  <Field label="Notes" htmlFor="textarea-master" hint="Keep it under 240 characters">
                    <Textarea id="textarea-master" size="md" placeholder="Add a note..." />
                  </Field>
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Wrap with Field. Use Input for a single line. Size sets padding and min-height.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack} style={{ maxWidth: "25.4rem" }}>
                  <Field label="Notes" htmlFor="textarea-lg">
                    <Textarea id="textarea-lg" size="lg" placeholder="Large" />
                  </Field>
                  <Field label="Notes" htmlFor="textarea-md">
                    <Textarea id="textarea-md" size="md" placeholder="Medium" />
                  </Field>
                  <Field label="Notes" htmlFor="textarea-sm">
                    <Textarea id="textarea-sm" size="sm" placeholder="Small" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>lg, md, and sm. Default is md. Same sizes as Input.</p>
              </div>
              <CodeBlock
                code={'<Field label="Notes" htmlFor="notes"><Textarea id="notes" size="lg" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Label start</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow} style={{ width: "35.56rem" }}>
                  <Field label="Notes" htmlFor="textarea-label-start" labelPosition="start">
                    <Textarea id="textarea-label-start" placeholder="Add a note..." />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  labelPosition=start puts the Field label on the left. Hint and error stay under the
                  control.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Notes" htmlFor="notes" labelPosition="start"><Textarea id="notes" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Hover and focus</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack} style={{ maxWidth: "25.4rem" }}>
                  <Field label="Notes, hover" htmlFor="textarea-demo-hover">
                    <Textarea id="textarea-demo-hover" demo="hover" placeholder="Add a note..." />
                  </Field>
                  <Field label="Notes, focus" htmlFor="textarea-demo-focus">
                    <Textarea id="textarea-demo-focus" demo="focus" placeholder="Add a note..." />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  demo holds the hover or focus look still so you can review it. It is for docs and
                  playgrounds only; in an app the browser sets these states.
                </p>
              </div>
              <CodeBlock
                code={`<Field label="Notes, hover" htmlFor="notes-hover"><Textarea id="notes-hover" demo="hover" placeholder="Add a note..." /></Field>
<Field label="Notes, focus" htmlFor="notes-focus"><Textarea id="notes-focus" demo="focus" placeholder="Add a note..." /></Field>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Error</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow} style={{ width: "25.4rem" }}>
                  <Field label="Notes" htmlFor="textarea-error" error="Notes can't be empty">
                    <Textarea id="textarea-error" error placeholder="Add a note..." />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>error on Field for the message. error on Textarea for the border.</p>
              </div>
              <CodeBlock
                code={'<Field label="Notes" htmlFor="notes" error="Notes can\'t be empty"><Textarea id="notes" error /></Field>'}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
