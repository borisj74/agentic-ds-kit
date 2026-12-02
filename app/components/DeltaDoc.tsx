"use client";

import { useState } from "react";
import { Delta } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

export function DeltaDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Delta</h2>
        <p className={styles.lede}>
          How a value moved: an arrow and the signed change, no fill. Money changes are a Delta, never a Badge.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="delta-master">
        <div className={styles.masterHeader}>
          <h2 id="delta-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>Up $600 against last month, medium size, tone from direction. Variants shows down, flat and tone overrides.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <Delta value="+$600" direction="up" />
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Write the sign in value (+$600, −$90) or say No change, so the arrow and colour are never the
                  only signal. Tone follows direction; override it when a rise is bad news, like costs.
                </p>
              </div>
              <CodeBlock
                code={`<Delta
  value="+$600"
  direction="up"
/>`}
              />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Directions</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Delta value="+$600" direction="up" />
                  <Delta value="−$90" direction="down" />
                  <Delta value="No change" direction="flat" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Up is success, down is danger, flat is neutral.</p>
              </div>
              <CodeBlock
                code={
                  '<Delta value="+$600" direction="up" />\n<Delta value="−$90" direction="down" />\n<Delta value="No change" direction="flat" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tone override</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Delta value="+$1,240" direction="up" tone="danger" />
                  <Delta value="−0.5 pt" direction="down" tone="success" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Costs that went up are bad news; churn that went down is good news. The arrow still shows
                  the direction.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Delta value="+$1,240" direction="up" tone="danger" />\n<Delta value="−0.5 pt" direction="down" tone="success" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Better or worse</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Delta value="+6.3 pts" direction="up" goodWhen="up" />
                  <Delta value="+17%" direction="up" goodWhen="down" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Pass goodWhen when a rise can be bad news, like cost or latency. The text starts with Better or
                  Worse and only Worse is coloured.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Delta value="+6.3 pts" direction="up" goodWhen="up" />\n<Delta value="+17%" direction="up" goodWhen="down" />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Delta value="+$600" direction="up" size="sm" />
                  <Delta value="+$600" direction="up" size="md" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>sm 12/16 for dense rows and Scorecard. md 14/20 for table rows.</p>
              </div>
              <CodeBlock code={'<Delta value="+$600" direction="up" size="sm" />\n<Delta value="+$600" direction="up" />'} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
