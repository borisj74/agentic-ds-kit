"use client";

import { useRouter } from "next/navigation";
import { Button, CodeSnippet, TextReveal } from "agentic-ds-kit";
import type { HomeCounts } from "@/lib/home-counts";
import { ChatGptMark, ClaudeMark, CursorMark } from "../ToolLogos";
import { INSTALL_COMMAND } from "@/lib/home.sample";
import styles from "./Home.module.css";

/** The agents the hero names, each with its mark (from ToolLogos; Codex uses the OpenAI mark). */
const AGENTS = [
  { name: "Claude Code", Mark: ClaudeMark },
  { name: "Cursor", Mark: CursorMark },
  { name: "Codex", Mark: ChatGptMark },
];

/** The four kinds the hero counts, in the order the library tabs show them. */
const COUNT_KINDS = [
  { key: "components", label: "components" },
  { key: "blocks", label: "blocks" },
  { key: "screens", label: "screens" },
  { key: "patterns", label: "patterns" },
] as const;

/**
 * Hero: the promise (free first, its second line muted), one line naming what Nistha is, the counts from contracts/index.json set
 * large as the page's signature (each figure over its kind), two
 * ways in, the install command as one slim kit CodeSnippet to copy and the licence under it. It stays short so the audience section's
 * screen peeks into the first view; the agents it works with sit under that screen (HomeWorksWith).
 * The kit Button has no link form, so both actions navigate with the router. The actions and the
 * install line never wait on the entrance motion: they show from the first paint whatever happens.
 */
export function HomeHero({ counts }: { counts: HomeCounts }) {
  const router = useRouter();

  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.heroCopy}>
        <h1 id="home-title" className={styles.heroTitle}>
          <span className={styles.heroLine} data-motion="hero">
            <TextReveal as="span">A free design system your agent reads,</TextReveal>
          </span>{" "}
          <span className={`${styles.heroLine} ${styles.heroLineMuted}`} data-motion="hero">
            <TextReveal as="span">then builds with</TextReveal>
          </span>
        </h1>
        <p className={`${styles.sub} ${styles.heroLede}`} data-motion="hero">
          Nistha is the Agentic Design System: React components and screens your coding agent imports instead of inventing
        </p>
        <dl className={styles.counts} aria-label="What the kit has" data-motion="hero">
          {COUNT_KINDS.map(({ key, label }) => (
            <div key={key} className={styles.count}>
              <dt className={styles.countLabel}>{label}</dt>
              <dd className={styles.countValue}>{counts[key]}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.actions}>
          <Button size="lg" iconEnd="ArrowRight" onClick={() => router.push("/get-started")}>
            Get started
          </Button>
          <Button size="lg" appearance="outline" mode="neutral" onClick={() => router.push("/components")}>
            Browse components
          </Button>
        </div>
        <div className={styles.heroInstall}>
          <CodeSnippet code={INSTALL_COMMAND} ariaLabel="Install command" wrap />
        </div>
        <p className={`${styles.license} ${styles.heroLicense}`}>MIT licensed, no account</p>
      </div>
    </section>
  );
}

/** Who builds with it: one quiet line under the audience section's screen. */
export function HomeWorksWith() {
  return (
    <div className={`${styles.heroCopy} ${styles.worksWithRow}`}>
      <div className={styles.meta}>
        <p className={styles.worksWith}>
          Works with{" "}
          {AGENTS.map(({ name, Mark }, index) => (
            <span key={name}>
              <span className={styles.agent}>
                <Mark size={20} />
                {name}
              </span>
              {index < AGENTS.length - 2 ? ", " : index === AGENTS.length - 2 ? " and " : ""}
            </span>
          ))}
          , over MCP
        </p>
      </div>
    </div>
  );
}
