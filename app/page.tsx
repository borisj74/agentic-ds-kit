import type { Metadata } from "next";
import NextLink from "next/link";
import { LinkList } from "agentic-ds-kit";
import kitPackage from "agentic-ds-kit/package.json";
import { canonical } from "@/lib/site";
import { HOME_COUNTS } from "@/lib/home-counts";
import { ASK_AI, HOME_FAQ } from "@/lib/home.sample";
import { HomeAudience } from "./_components/home/HomeAudience";
import { HomeClosing, HomeFooter } from "./_components/home/HomeFooter";
import { HomeFree } from "./_components/home/HomeFree";
import { HomeHero } from "./_components/home/HomeHero";
import { HomeMotion } from "./_components/home/HomeMotion";
import { HomeNav } from "./_components/home/HomeNav";
import { HomeProof } from "./_components/home/HomeProof";
import { HomeSetup } from "./_components/home/HomeSetup";
import { HomeShowcase } from "./_components/home/HomeShowcase";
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
export default function Home() {
  return (
    <HomeTheme className={styles.landing}>
      <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      <HomeMotion />
      <NextLink className={styles.skip} href="#main">
        Skip to content
      </NextLink>
      <HomeNav />
      <main id="main" className={styles.home} tabIndex={-1}>
        <HomeHero counts={HOME_COUNTS} />
        <HomeFree counts={HOME_COUNTS} />
        <HomeAudience />
        <HomeSetup />
        <HomeProof />
        <HomeShowcase />

        <section className={styles.section} aria-labelledby="faq-title">
          <div className={styles.head}>
            <h2 id="faq-title" className={styles.title}>
              Before you install
            </h2>
          </div>
          <dl className={styles.faq}>
            {HOME_FAQ.map((item) => (
              <div key={item.id} className={styles.faqItem}>
                <dt className={styles.faqQuestion}>{item.title}</dt>
                <dd className={styles.faqAnswer}>{item.content}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.ask}>
            <h3 className={styles.cellTitle}>Ask an AI about Nistha</h3>
            <p className={styles.cellText}>Each link opens the assistant with a question that points it at llms.txt.</p>
            <LinkList label="Ask an AI about Nistha" items={ASK_AI} />
          </div>
        </section>

        <HomeClosing />
      </main>
      <HomeFooter version={kitPackage.version} />
    </HomeTheme>
  );
}
