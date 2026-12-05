"use client";

import { useState, type ReactNode } from "react";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions, type DemoAction } from "./DemoActions";

export interface AgentVariantDoc {
  title: string;
  about: string;
  code: string;
  render: ReactNode;
}

/**
 * Shared frame for the agent pattern docs from batch 3 on: the same hero, Master (Preview, with
 * optional demo actions under the component) and Variants list as the hand-written docs, so the K79 stage picks them up the same way.
 */
export function AgentDocFrame({
  id,
  name,
  lede,
  summary,
  preview,
  onReset,
  actions,
  usage,
  code,
  variants,
  frame,
}: {
  id: string;
  name: string;
  lede: string;
  summary: string;
  preview: ReactNode;
  /** Shows a Reset button under the component, to replay the demo. */
  onReset?: () => void;
  /** More demo buttons in the same row, after Reset. */
  actions?: DemoAction[];
  usage: string;
  code: string;
  variants: AgentVariantDoc[];
  /** Docs preview frame for the preview and every variant: sm 390, md 480, full canvas. Unset leaves each demo to size itself. */
  frame?: "sm" | "md" | "full";
}) {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const frameClass = frame === "sm" ? styles.frameSm : frame === "md" ? styles.frameMd : frame === "full" ? styles.frameFull : undefined;
  const framed = (node: ReactNode) => (frameClass ? <div className={frameClass}>{node}</div> : node);
  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>{name}</h2>
        <p className={styles.lede}>{lede}</p>
      </header>

      <section className={styles.master} aria-labelledby={`${id}-master`}>
        <div className={styles.masterHeader}>
          <h2 id={`${id}-master`} className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>{summary}</p>
          <DocTabList value={tab} onChange={(next) => setTab(next as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                {onReset || actions?.length ? (
                  <div className={frameClass ? `${styles.canvasStack} ${frameClass}` : styles.canvasStack}>
                    {preview}
                    <DemoActions onReset={onReset} actions={actions} />
                  </div>
                ) : (
                  framed(preview)
                )}
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>{usage}</p>
              </div>
              <CodeBlock code={code} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            {variants.map((doc) => (
              <section key={doc.title} className={styles.example}>
                <h2 className={styles.exampleTitle}>{doc.title}</h2>
                <div className={styles.exampleCanvas}>{framed(doc.render)}</div>
                <div>
                  <h3 className={styles.usageTitle}>Usage</h3>
                  <p className={styles.usageBody}>{doc.about}</p>
                </div>
                <CodeBlock code={doc.code} />
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
