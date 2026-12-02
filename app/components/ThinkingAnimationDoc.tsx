"use client";

import { useState } from "react";
import { ThinkingAnimation } from "agentic-ds-kit";
import type { ThinkingAnimationSize } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const SIZES: ThinkingAnimationSize[] = ["sm", "md", "lg"];

const MASTER_CODE = `<ThinkingAnimation
  label="Thinking"
  size="md"
/>`;

export function ThinkingAnimationDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>ThinkingAnimation</h2>
        <p className={styles.lede}>
          A calm processing indicator for assistants and short system waits. Not
          LoadingAnimation. Not Spinner.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="thinkinganimation-master">
        <div className={styles.masterHeader}>
          <h2 id="thinkinganimation-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Show only while work is actively happening. md, with its label. Variants shows the sizes.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <ThinkingAnimation label="Thinking" size="md" />
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use ThinkingAnimation while an assistant or agent is working. Hide it when the
                  wait ends. Not LoadingAnimation.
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
                  {SIZES.map((step) => (
                    <ThinkingAnimation key={step} label="Thinking" size={step} />
                  ))}
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use sm in tight chrome, md for most waits, and lg when the indicator is the
                  focus.
                </p>
              </div>
              <CodeBlock
                code={SIZES.map((step) => `<ThinkingAnimation label="Thinking" size="${step}" />`).join("\n")}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
