"use client";

import { blockGroups, isDeprecatedBlock } from "@/lib/blocks";
import { ScaledFrame } from "../_components/PatternPreview";
import { blockFrameUrl } from "../_components/BlockPreview";
import { ScreenCard } from "../_components/ScreenCard";
import { usePreviewMode } from "../_components/ThemeScope";
import styles from "../patterns/patterns.module.css";
import playground from "../playground.module.css";

/** Thumbnail scale: small enough to show a real area of the block, big enough to read. */
const THUMB_SCALE = 0.65;

/**
 * Every block as a card, grouped by the job it does (BLOCK_GROUPS): a live thumbnail (the block's
 * top-left at desktop width, cropped so it stays readable), its name and one line from the
 * contract's summary. A deprecated block shows a Deprecated badge in place of its category. A card
 * opens the block's page. Thumbnails follow the saved preview theme, else the site's light / dark.
 */
export function BlocksIndex() {
  const mode = usePreviewMode();

  return (
    <article>
      <h1 className={playground.pageTitle}>Blocks</h1>
      <p className={playground.pageLead}>
        A block is a kit component for a whole area of a screen, built from other kit components. Import it like any
        component and give it your data.
      </p>
      {blockGroups().map((group) => {
        const headingId = `blocks-${group.label.toLowerCase()}`;
        return (
          <section key={group.label} className={styles.section} aria-labelledby={headingId}>
            <h2 id={headingId} className={styles.sectionTitle}>
              {group.label}
            </h2>
            <div className={playground.screenList}>
              <div className={playground.screenGrid}>
                {group.docs.map((doc) => {
                  const deprecated = isDeprecatedBlock(doc);
                  return (
                    <ScreenCard
                      key={doc.slug}
                      headingLevel={3}
                      tag={deprecated ? "Deprecated" : doc.contract.category}
                      tagTone={deprecated ? "warning" : "neutral"}
                      title={doc.label}
                      description={doc.contract.summary}
                      href={`/blocks/${doc.slug}`}
                      thumb={
                        <ScaledFrame
                          src={blockFrameUrl(doc.slug, mode)}
                          title={`${doc.label} block`}
                          interactive={false}
                          crop={THUMB_SCALE}
                          deferUntilVisible
                        />
                      }
                    />
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}
    </article>
  );
}
