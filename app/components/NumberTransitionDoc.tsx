"use client";

import { useState } from "react";
import { NumberTransition } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

const MASTER_CODE = `<NumberTransition
  value={12840}
  format={(n) => Number(n).toLocaleString("en-US")}
/>`;

export function NumberTransitionDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [value, setValue] = useState(12840);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>NumberTransition</h2>
        <p className={styles.lede}>
          Rolling digits for live metrics and counters. Tabular numerals. Not a CountUp
          cousin.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="numbertransition-master">
        <div className={styles.masterHeader}>
          <h2 id="numbertransition-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            A count at md. Increase or Decrease to watch the digits roll. Variants shows the sizes.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <NumberTransition value={value} format={(n) => Number(n).toLocaleString("en-US")} />
                  <DemoActions
                    actions={[
                      { label: "Increase", onClick: () => setValue((v) => v + 137) },
                      { label: "Decrease", onClick: () => setValue((v) => Math.max(0, v - 89)) },
                    ]}
                  />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use NumberTransition for live metrics that change in place. Pass format for
                  grouped digits. Tabular numerals keep the row stable.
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
                <div className={styles.previewRow}>
                  <NumberTransition size="sm" value={420} />
                  <NumberTransition size="md" value={12840} />
                  <NumberTransition size="lg" value={987654} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use sm in dense rows, md for most metrics, and lg when the number is the page
                  hero.
                </p>
              </div>
              <CodeBlock
                code={[
                  "<NumberTransition size=\"sm\" value={420} />",
                  "<NumberTransition size=\"md\" value={12840} />",
                  "<NumberTransition size=\"lg\" value={987654} />",
                ].join("\n")}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
