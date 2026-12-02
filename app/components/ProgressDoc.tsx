"use client";

import { useState } from "react";
import { Progress } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MASTER_VALUE = 33;
const PREVIEW_FILL = { maxWidth: "24rem" } as const;
const STACK = { display: "grid", gap: "var(--space-4)" } as const;
const ALIGN_STACK = {
  display: "grid",
  justifyItems: "center",
  alignItems: "start",
  gap: "var(--space-6)",
} as const;

const MASTER_CODE = `<Progress
  value={${MASTER_VALUE}}
/>`;

export function ProgressDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Progress</h2>
        <p className={styles.lede}>
          Task completion as a bar or circle, 0 to 100. Percent can overlay the track, sit at the
          end, or sit in the ring hole. Tones are brand, warning, danger, and muted. Fill grows once
          on load. Not ProgressLabel or ProgressIndicator.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="progress-master">
        <div className={styles.masterHeader}>
          <h2 id="progress-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Determinate medium bar at 33. Variants shows the percent, tones, label and the circle
            and semicircle shapes.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Progress value={MASTER_VALUE} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Known percent only. Cell type=progress composes this. Do not invent
                  ProgressLabel, ProgressValue, ProgressIndicator, or MeterCircle.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Overlay value</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <div style={STACK}>
                    <Progress value={25} showValue valuePosition="overlay" />
                    <Progress value={50} showValue valuePosition="overlay" />
                    <Progress value={100} showValue valuePosition="overlay" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Percent sits on the bar.</p>
              </div>
              <CodeBlock
                code={
                  '<Progress value={25} showValue valuePosition="overlay" />\n<Progress value={50} showValue valuePosition="overlay" />\n<Progress value={100} showValue valuePosition="overlay" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>End value</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <div style={STACK}>
                    <Progress value={25} showValue valuePosition="end" />
                    <Progress value={50} showValue valuePosition="end" />
                    <Progress value={100} showValue valuePosition="end" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Percent sits after the bar.</p>
              </div>
              <CodeBlock
                code={
                  '<Progress value={25} showValue valuePosition="end" />\n<Progress value={50} showValue valuePosition="end" />\n<Progress value={100} showValue valuePosition="end" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tones</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <div style={STACK}>
                    <Progress value={50} showValue valuePosition="overlay" tone="brand" />
                    <Progress value={50} showValue valuePosition="overlay" tone="success" />
                    <Progress value={50} showValue valuePosition="overlay" tone="warning" />
                    <Progress value={50} showValue valuePosition="overlay" tone="danger" />
                    <Progress value={50} showValue valuePosition="overlay" tone="muted" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  brand, success, warning, danger, and muted on the same piece. success is a finished or healthy result. No extra tones.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Progress value={50} showValue valuePosition="overlay" tone="brand" />\n<Progress value={50} showValue valuePosition="overlay" tone="success" />\n<Progress value={50} showValue valuePosition="overlay" tone="warning" />\n<Progress value={50} showValue valuePosition="overlay" tone="danger" />\n<Progress value={50} showValue valuePosition="overlay" tone="muted" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <div style={STACK}>
                    <Progress value={40} size="sm" label="Sync (small)" />
                    <Progress value={40} size="md" label="Sync (medium)" />
                    <Progress value={40} size="lg" label="Sync (large)" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Default is md. Use sm inside table cells and list rows, and lg when the bar is the main
                  status on a card or page.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Progress value={40} size="sm" label="Sync (small)" />\n<Progress value={40} size="md" label="Sync (medium)" />\n<Progress value={40} size="lg" label="Sync (large)" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Circle and semicircle</h2>
              <div className={styles.exampleCanvas}>
                <div style={ALIGN_STACK}>
                  <Progress value={50} size="md" shape="circle" showValue />
                  <Progress value={50} size="md" shape="semicircle" showValue />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Donut ring on the same piece. Semicircle is a bottom U: 0% empty, 100% full.
                  Percent sits in the hole or the bowl. Not MeterCircle.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Progress value={50} size="md" shape="circle" showValue />\n<Progress value={50} size="md" shape="semicircle" showValue />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Label and value</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Progress value={56} label="Upload progress" showValue />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  label and showValue sit on the same piece. No ProgressLabel or ProgressValue.
                </p>
              </div>
              <CodeBlock code={'<Progress value={56} label="Upload progress" showValue />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Indeterminate</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Progress indeterminate label="Importing invoices" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Work is underway and the percent is not known. Bar only. A third of the track slides
                  across; with reduced motion it is a faint still fill. No aria-valuenow.
                </p>
              </div>
              <CodeBlock code={'<Progress indeterminate label="Importing invoices" />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>When to use which</h2>
              <div>
                <p className={styles.usageBody}>
                  Skeleton for the first load of a known layout. Spinner for a short wait, and Button
                  loading for a button action. Progress when the percent is known, and indeterminate
                  Progress when work is underway and the percent is not. Empty or LoadError when it fails
                  or there is nothing. Keep Meter for zones, a datatip and reference lines.
                </p>
              </div>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
