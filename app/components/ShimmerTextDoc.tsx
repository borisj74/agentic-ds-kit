"use client";

import { useState } from "react";
import { ShimmerText } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MASTER_CODE = `<ShimmerText>
  Generating response…
</ShimmerText>`;

export function ShimmerTextDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>ShimmerText</h2>
        <p className={styles.lede}>
          Animated text for short, indeterminate processing. Not a Skeleton cousin.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="shimmertext-master">
        <div className={styles.masterHeader}>
          <h2 id="shimmertext-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            One processing line at md and normal speed. Variants shows sm, md and lg.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <ShimmerText>Generating response…</ShimmerText>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use ShimmerText for a short, indeterminate processing line. Keep the phrase
                  brief. Not a skeleton block.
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
                <div className={styles.previewStack}>
                  <ShimmerText size="sm">Loading summary…</ShimmerText>
                  <ShimmerText size="md">Generating response…</ShimmerText>
                  <ShimmerText size="lg">Preparing draft…</ShimmerText>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use sm in dense chrome, md for most waits, and lg when the line is the focus.
                </p>
              </div>
              <CodeBlock
                code={[
                  '<ShimmerText size="sm">Loading summary…</ShimmerText>',
                  '<ShimmerText size="md">Generating response…</ShimmerText>',
                  '<ShimmerText size="lg">Preparing draft…</ShimmerText>',
                ].join("\n")}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
