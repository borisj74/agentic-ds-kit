import type { Metadata } from "next";
import NextLink from "next/link";
import { Accordion } from "agentic-ds-kit";
import kitPackage from "agentic-ds-kit/package.json";
import { canonical } from "@/lib/site";
import { getGithubStars, starCountLabel } from "@/lib/github-stars";
import { HOME_COUNTS } from "@/lib/home-counts";
import { LIBRARY_BLOCKS, LIBRARY_PATTERNS, LIBRARY_SCREENS } from "@/lib/home-library";
import { HOME_FAQ } from "@/lib/home.sample";
import { HomeAudience } from "./_components/home/HomeAudience";
import { HomeClosing } from "./_components/home/HomeClosing";
import { HomeFooter } from "./_components/home/HomeFooter";
import { HomeHero, HomeWorksWith } from "./_components/home/HomeHero";
import { HomeLibrary } from "./_components/home/HomeLibrary";
import { HomeMotion } from "./_components/home/HomeMotion";
import { HomeNav } from "./_components/home/HomeNav";
import { HomeTheme } from "./_components/home/HomeTheme";
import styles from "./_components/home/Home.module.css";

export const metadata: Metadata = {
  title: { absolute: "Nistha Agentic Design System — free React components your AI agents build with" },
  ...canonical("/"),
};

/**
 * Runs before first paint on a full load, so CSS can hide the motion targets until GSAP takes
 * them over. Without JS it never runs and everything stays visible (see HomeMotion).
 */
const MOTION_SCRIPT = 'document.documentElement.setAttribute("data-home-motion","pending")';

/**
 * The docs home: the Nistha landing page. Kit components carry every control and every picture;
 * the page CSS sets the composition and the type. Its own top bar (no docs sidebar), light or dark
 * from the visitor's system, counts from contracts/index.json, and every link opens a docs page.
 */
export default async function Home() {
  const stars = starCountLabel(await getGithubStars());

  return (
    <HomeTheme className={styles.landing}>
      <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      <HomeMotion />
      <NextLink className={styles.skip} href="#main">
        Skip to content
      </NextLink>
      <HomeNav stars={stars} />
      <main id="main" className={styles.home} tabIndex={-1}>
        <HomeHero counts={HOME_COUNTS} />
        <HomeAudience />
        <HomeWorksWith />
        <HomeLibrary counts={HOME_COUNTS} blocks={LIBRARY_BLOCKS} screens={LIBRARY_SCREENS} patterns={LIBRARY_PATTERNS} />

        <section className={`${styles.section} ${styles.sectionTight}`} aria-labelledby="faq-title">
          <div className={`${styles.head} ${styles.headCentred}`}>
            <h2 id="faq-title" className={`${styles.title} ${styles.titleH4}`}>
              Before you install
            </h2>
          </div>
          <div className={styles.faq}>
            <Accordion items={HOME_FAQ} />
          </div>
        </section>

        <HomeClosing />
      </main>
      <HomeFooter version={kitPackage.version} />
    </HomeTheme>
  );
}
