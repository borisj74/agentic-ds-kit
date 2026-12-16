"use client";

import { SCREEN_DOCS } from "@/lib/screens";
import { ScaledFrame } from "../_components/PatternPreview";
import { ScreenCard } from "../_components/ScreenCard";
import { usePreviewMode } from "../_components/ThemeScope";
import playground from "../playground.module.css";

/** Thumbnail scale: small enough to show the page's layout, big enough to read. */
const THUMB_SCALE = 0.5;

/** Every screen as a card: its category, a live thumbnail, its name and the contract's summary. */
export function ScreensIndex() {
  const mode = usePreviewMode();

  return (
    <article>
      <h1 className={playground.pageTitle}>Screens</h1>
      <p className={playground.pageLead}>
        A screen is a whole page exported from the kit. Import it once, pass your data and callbacks; its nav, loading and
        empty states come with it.
      </p>
      <div className={playground.screenList}>
        <div className={playground.screenGrid}>
          {SCREEN_DOCS.map((doc) => (
            <ScreenCard
              key={doc.slug}
              tag={doc.contract.category}
              title={doc.label}
              description={doc.contract.summary}
              href={`/screens/${doc.slug}`}
              thumb={
                <ScaledFrame
                  src={`/frame/screens/${doc.slug}?mode=${mode}`}
                  title={`${doc.label} screen`}
                  interactive={false}
                  crop={THUMB_SCALE}
                  deferUntilVisible
                />
              }
            />
          ))}
        </div>
      </div>
    </article>
  );
}
