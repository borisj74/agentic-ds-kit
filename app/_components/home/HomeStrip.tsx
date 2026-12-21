"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Button } from "agentic-ds-kit";
import { GALLERY_ITEMS } from "@/lib/component-gallery";
import type { HomeCounts } from "@/lib/home-counts";
import { GITHUB_URL } from "@/lib/home.sample";
import { FitPreview } from "../../components/FitPreview";
import { HomeStripPreview } from "../../components/HomeStripPreview";
import { PreviewScope } from "../ThemeScope";
import { GitHubMark } from "../ToolLogos";
import gallery from "../../components/ComponentGallery.module.css";
import styles from "./Home.module.css";
import strip from "./HomeStrip.module.css";

/** The two rows of live parts, each a kit organism an agent app needs. */
const ROWS = [
  ["approvalcard", "toolcallcard", "agentplan", "runcost", "contextwindow", "permissionrequest"],
  ["terminalstream", "inlinediff", "tracewaterfall", "memorypanel", "citedanswer", "autonomydial"],
];

/** "Approval Card" → "Approval card": gallery names in sentence case. */
const sentence = (label: string) => label.charAt(0) + label.slice(1).toLowerCase();

const ITEMS = new Map(GALLERY_ITEMS.map((item) => [item.id, item]));

/** How fast the rows drift, in pixels a second. */
const DRIFT = 24;

/**
 * Everything is free: the whole catalog's count from contracts/index.json, the licence, the way
 * into the library and the repo, then two rows of live kit parts that drift sideways in opposite
 * directions, looping. Hover or focus pauses a row; reduced motion keeps them still. The arrows
 * move both rows by one card. Each card opens that part's docs page.
 */
export function HomeStrip({ counts }: { counts: HomeCounts }) {
  const router = useRouter();
  const rows = useRef<(HTMLUListElement | null)[]>([]);
  /** Until when (performance.now) the drift waits, after an arrow press. */
  const held = useRef(0);
  const total = counts.components + counts.blocks + counts.patterns + counts.screens;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lists = rows.current.filter((row): row is HTMLUListElement => row !== null);
    // Each row holds its items twice: one loop is the distance to the first item's copy.
    const half = (row: HTMLUListElement) => {
      const items = row.children;
      const copy = items[items.length / 2] as HTMLElement | undefined;
      return copy ? copy.offsetLeft - (items[0] as HTMLElement).offsetLeft : row.scrollWidth / 2;
    };
    const pos = lists.map((row, index) => (index % 2 ? half(row) / 2 : 0));
    lists.forEach((row, index) => (row.scrollLeft = pos[index]));
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const step = (DRIFT * (now - last)) / 1000;
      last = now;
      lists.forEach((row, index) => {
        const paused = now < held.current || row.matches(":hover, :focus-within");
        if (paused) {
          pos[index] = row.scrollLeft;
          return;
        }
        const loop = half(row);
        let next = pos[index] + (index % 2 ? -step : step);
        if (next >= loop) next -= loop;
        if (next < 0) next += loop;
        pos[index] = next;
        row.scrollLeft = next;
      });
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const move = (direction: 1 | -1) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    held.current = performance.now() + 800;
    for (const row of rows.current) {
      if (!row) continue;
      const card = row.querySelector("li");
      const step = card ? card.getBoundingClientRect().width : row.clientWidth / 2;
      row.scrollBy({ left: direction * step, behavior: reduce ? "auto" : "smooth" });
    }
  };

  return (
    <section className={`${styles.section} ${styles.sectionTight} ${strip.section}`} aria-labelledby="strip-title">
      <div className={`${styles.head} ${styles.headCentred}`}>
        <h2 id="strip-title" className={`${styles.title} ${styles.titleH3}`}>
          {`${total} pieces, all free`}
        </h2>
        <p className={styles.sub}>
          Components, blocks, patterns and screens, MIT licensed. Each one has its own page, a live demo and a contract
          your agent reads.
        </p>
        <div className={styles.actions}>
          <Button size="lg" appearance="outline" mode="neutral" iconEnd="ArrowRight" onClick={() => router.push("/components")}>
            Browse the library
          </Button>
          <Button
            size="lg"
            appearance="outline"
            mode="neutral"
            iconStart={<GitHubMark size={16} />}
            onClick={() => window.open(GITHUB_URL, "_blank", "noopener")}
          >
            Star on GitHub
          </Button>
        </div>
      </div>

      <div className={strip.strip}>
        {/* One preview theme for every tile: one scope, so the page carries its CSS once, not per tile. */}
        <PreviewScope className={strip.rows}>
          {ROWS.map((ids, index) => (
            <ul
              key={ids[0]}
              ref={(node) => {
                rows.current[index] = node;
              }}
              className={strip.row}
              aria-label={index === 0 ? "Kit parts" : "More kit parts"}
            >
              {[...ids, ...ids].map((id, place) => {
                const item = ITEMS.get(id);
                if (!item) return null;
                // The second copy only fills the loop: hidden from assistive tech and the tab order.
                const copy = place >= ids.length;
                return (
                  <li key={`${id}-${place}`} className={strip.item} aria-hidden={copy || undefined} inert={copy || undefined}>
                    <div className={strip.tile}>
                      {/* Live preview, decorative here: inert keeps its controls out of the tab order. */}
                      <div className={`${gallery.preview} ${strip.preview}`} inert>
                        <div className={gallery.previewScope}>
                          <FitPreview>
                            <HomeStripPreview id={id} />
                          </FitPreview>
                        </div>
                      </div>
                      <p className={strip.label}>{sentence(item.label)}</p>
                    </div>
                    <Link href={item.href} className={strip.hit} aria-label={item.label} />
                  </li>
                );
              })}
            </ul>
          ))}
        </PreviewScope>
        <div className={strip.arrows}>
          <Button appearance="outline" mode="neutral" shape="pill" iconStart="ArrowLeft" ariaLabel="Previous parts" onClick={() => move(-1)} />
          <Button appearance="outline" mode="neutral" shape="pill" iconStart="ArrowRight" ariaLabel="Next parts" onClick={() => move(1)} />
        </div>
      </div>
    </section>
  );
}
