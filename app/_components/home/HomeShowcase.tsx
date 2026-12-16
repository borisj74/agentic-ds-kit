"use client";

import NextLink from "next/link";
import { useState } from "react";
import { BlurCrossfade, CodeSnippet, Link, Tabs } from "agentic-ds-kit";
import { screenPrompt } from "@/lib/pattern-prompt";
import { SCREEN_DOCS } from "@/lib/screens";
import { ScaledFrame } from "../PatternPreview";
import { useHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

/**
 * Showcase: every kit screen as a large live preview, one tab each, with the prompt that builds it
 * (the same prompt its docs page offers). Only the open tab mounts its frame.
 */
export function HomeShowcase() {
  const mode = useHomeMode();
  const [value, setValue] = useState(SCREEN_DOCS[0].slug);
  const current = SCREEN_DOCS.find((doc) => doc.slug === value) ?? SCREEN_DOCS[0];

  return (
    <section className={styles.section} aria-labelledby="showcase-title">
      <div className={styles.head}>
        <h2 id="showcase-title" className={styles.title}>{`${SCREEN_DOCS.length} screens, one prompt each`}</h2>
        <BlurCrossfade contentKey={current.slug} label={current.label}>
          <p className={`${styles.sub} ${styles.caption}`}>{current.contract.summary ?? current.contract.intent}</p>
        </BlurCrossfade>
      </div>
      <div>
        <Tabs
          ariaLabel="Screens"
          overflow="more"
          value={value}
          onChange={setValue}
          items={SCREEN_DOCS.map((doc) => ({
            id: doc.slug,
            label: doc.label,
            content: (
              <div className={styles.show}>
                <div className={styles.showFrame} inert>
                  <ScaledFrame src={`/frame/screens/${doc.slug}?mode=${mode}`} title={`${doc.label} screen`} interactive={false} />
                </div>
                <div className={styles.showSide}>
                  <CodeSnippet title="Prompt" code={screenPrompt(doc.name, doc.contract, "default")} wrap maxHeight="24rem" />
                  <Link href={`/screens/${doc.slug}`} linkAs={NextLink} variant="standalone">
                    {`Open ${doc.label}`}
                  </Link>
                </div>
              </div>
            ),
          }))}
        />
      </div>
    </section>
  );
}
