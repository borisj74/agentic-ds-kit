"use client";

import { ScaledFrame } from "./PatternPreview";
import { blockFrameUrl } from "./BlockPreview";
import { usePatternTheme } from "./ThemeScope";
import { CodeBlock } from "../components/CodeBlock";
import type { BlockExample } from "@/lib/blocks/types";
import styles from "../patterns/patterns.module.css";
import playground from "../playground.module.css";

/**
 * A block's other variants, lower on its page. Each gets its own frame at the block's preview
 * width, so the main preview shows only the block's main view.
 */
export function BlockExamples({
  slug,
  title,
  width,
  examples,
}: {
  slug: string;
  title: string;
  width: number;
  examples: BlockExample[];
}) {
  const mode = usePatternTheme()?.mode ?? "light";
  return (
    <section className={styles.section} aria-labelledby={`${slug}-variants`}>
      <h2 id={`${slug}-variants`} className={styles.sectionTitle}>
        Variants
      </h2>
      {examples.map((example) => (
        <div key={example.id} className={styles.section}>
          <h3 className={styles.sectionTitle}>{example.title}</h3>
          <p className={playground.body}>{example.about}</p>
          <ScaledFrame
            src={`${blockFrameUrl(slug, mode)}&example=${encodeURIComponent(example.id)}`}
            title={`${title}: ${example.title}`}
            size={{ width, height: example.height }}
          />
          <CodeBlock code={example.code} />
        </div>
      ))}
    </section>
  );
}
