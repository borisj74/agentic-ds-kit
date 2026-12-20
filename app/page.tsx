import type { Metadata } from "next";
import NextLink from "next/link";
import kitPackage from "agentic-ds-kit/package.json";
import { canonical, SITE_URL } from "@/lib/site";
import { describe, SITE_NAME } from "@/lib/seo";
import { getGithubStars, starCountLabel } from "@/lib/github-stars";
import { HOME_COUNTS } from "@/lib/home-counts";
import { LIBRARY_BLOCKS, LIBRARY_PATTERNS, LIBRARY_SCREENS } from "@/lib/home-library";
import { HomeAudience } from "./_components/home/HomeAudience";
import { HomeBento } from "./_components/home/HomeBento";
import { HomeFaq } from "./_components/home/HomeFaq";
import { HomeFooter } from "./_components/home/HomeFooter";
import { HomeHero } from "./_components/home/HomeHero";
import { HomeInstall } from "./_components/home/HomeInstall";
import { HomeLibrary } from "./_components/home/HomeLibrary";
import { HomeMotion } from "./_components/home/HomeMotion";
import { HomeNav } from "./_components/home/HomeNav";
import { HomeStrip } from "./_components/home/HomeStrip";
import { HomeTheme } from "./_components/home/HomeTheme";
import { HomeThemes } from "./_components/home/HomeThemes";
import styles from "./_components/home/Home.module.css";

const HOME_DESCRIPTION =
  "Nistha is a free, MIT-licensed agentic design system with React components, tokens and JSON contracts that your AI coding agents use to build product UI.";

export const metadata: Metadata = {
  title: { absolute: "Nistha Agentic Design System — free React components your AI agents build with" },
  ...canonical("/"),
  ...describe(HOME_DESCRIPTION),
};

/** Structured data for search engines and AI tools: the site and the code it documents. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      description: HOME_DESCRIPTION,
    },
    {
      "@type": "SoftwareSourceCode",
      name: SITE_NAME,
      url: SITE_URL,
      codeRepository: "https://github.com/borisj74/agentic-ds-kit",
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      license: "https://opensource.org/licenses/MIT",
      sameAs: ["https://www.npmjs.com/package/agentic-ds-kit"],
      isAccessibleForFree: true,
    },
  ],
};

/** `<` escaped so nothing in the payload can close the script tag (Next's JSON-LD guide). */
const JSON_LD_SCRIPT = JSON.stringify(JSON_LD).replace(/</g, "\\u003c");

/**
 * Runs before first paint on a full load, so CSS can hide the motion targets until GSAP takes
 * them over. Without JS it never runs and everything stays visible (see HomeMotion).
 */
const MOTION_SCRIPT = 'document.documentElement.setAttribute("data-home-motion","pending")';

/**
 * The docs home: the Nistha landing page. Kit components carry every control and every picture;
 * the page CSS sets the composition and the type. Its own top bar (no docs sidebar), light or dark
 * from the visitor's system until they switch it, counts from contracts/index.json, and every
 * link opens a docs page.
 */
export default async function Home() {
  const stars = starCountLabel(await getGithubStars());

  return (
    <HomeTheme className={styles.landing}>
      <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD_SCRIPT }} />
      <HomeMotion />
      <NextLink className={styles.skip} href="#main">
        Skip to content
      </NextLink>
      <HomeNav stars={stars} />
      <main id="main" className={styles.home} tabIndex={-1}>
        <HomeHero />
        <HomeLibrary blocks={LIBRARY_BLOCKS} screens={LIBRARY_SCREENS} patterns={LIBRARY_PATTERNS} />
        <HomeAudience />
        <HomeStrip counts={HOME_COUNTS} />
        <HomeThemes />
        <HomeInstall />
        <HomeBento />
        <HomeFaq />
      </main>
      <HomeFooter version={kitPackage.version} />
    </HomeTheme>
  );
}
