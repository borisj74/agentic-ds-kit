"use client";

import { useState } from "react";
import { Carousel } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import doc from "./CarouselDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

function numberedPanels(count = 5) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className={doc.panel}>
      {i + 1}
    </div>
  ));
}

const MASTER_CODE = `<Carousel
  items={[panel, panel, panel, panel, panel]}
  showIndex
/>`;

export function CarouselDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Carousel</h2>
        <p className={styles.lede}>
          Swipe through slides. Prev and next are kit Buttons. Not Content, Item,
          Previous, or Next cousins.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="carousel-master">
        <div className={styles.masterHeader}>
          <h2 id="carousel-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Five slides labeled 1 to 5, horizontal, with the Slide N of M caption. Variants shows
            three-up and loop.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={`${styles.previewFill} ${doc.previewPad}`}>
                  <Carousel items={numberedPanels(5)} showIndex />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  One full slide at a time. Arrows sit outside the track.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Three-up</h2>
              <div className={styles.exampleCanvas}>
                <div className={`${styles.previewFill} ${doc.previewPad} ${doc.previewPadWide}`}>
                  <Carousel items={numberedPanels(5)} slidesPerView={3} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Peek adjacent slides with slidesPerView 3.</p>
              </div>
              <CodeBlock
                code={`<Carousel
  items={[panel, panel, panel, panel, panel]}
  slidesPerView={3}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Loop</h2>
              <div className={styles.exampleCanvas}>
                <div className={`${styles.previewFill} ${doc.previewPad}`}>
                  <Carousel items={numberedPanels(5)} loop />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Loop wraps from the last slide back to the first. Prev and next stay enabled.
                </p>
              </div>
              <CodeBlock
                code={`<Carousel
  items={[panel, panel, panel, panel, panel]}
  loop
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Vertical</h2>
              <div className={styles.exampleCanvas}>
                <div className={`${styles.previewFill} ${doc.previewPad} ${doc.previewPadVertical}`}>
                  <Carousel items={numberedPanels(5)} orientation="vertical" ariaLabel="Vertical slides" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Vertical stacks slides top to bottom, with up and down arrows. Use it in a narrow side column
                  where a sideways track has no room.
                </p>
              </div>
              <CodeBlock
                code={`<Carousel
  items={[panel, panel, panel, panel, panel]}
  orientation="vertical"
  ariaLabel="Vertical slides"
/>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
