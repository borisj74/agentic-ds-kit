"use client";

import { useRouter } from "next/navigation";
import { Button, TextReveal } from "agentic-ds-kit";
import type { HomeCounts } from "@/lib/home-counts";
import { ChatGptMark, ClaudeMark, CursorMark } from "../ToolLogos";
import { HomeCanvas } from "./HomeCanvas";
import styles from "./Home.module.css";

/** The agents the hero names, each with its mark (from ToolLogos; Codex uses the OpenAI mark). */
const AGENTS = [
  { name: "Claude Code", Mark: ClaudeMark },
  { name: "Cursor", Mark: CursorMark },
  { name: "Codex", Mark: ChatGptMark },
];

/**
 * Hero: the promise, the counts from contracts/index.json, two ways in and the agents it works with,
 * then the canvas where those agents build a screen from kit parts.
 * The kit Button has no link form, so both actions navigate with the router.
 */
export function HomeHero({ counts }: { counts: HomeCounts }) {
  const router = useRouter();

  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.heroCopy}>
        <h1 id="home-title" className={styles.heroTitle}>
          <span className={styles.heroLine} data-motion="hero">
            <TextReveal as="span">The design system your AI agents build with.</TextReveal>
          </span>
        </h1>
        <p className={styles.lead} data-motion="hero">
          <strong className={styles.leadCounts}>
            {`${counts.components} components, ${counts.blocks} blocks, ${counts.patterns} patterns and ${counts.screens} screens`}
          </strong>
        </p>
        <div className={styles.actions} data-motion="hero">
          <Button size="lg" iconEnd="ArrowRight" onClick={() => router.push("/get-started")}>
            Get started
          </Button>
          <Button size="lg" appearance="outline" mode="neutral" onClick={() => router.push("/components")}>
            Browse components
          </Button>
        </div>
        <div className={styles.meta} data-motion="hero">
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
          <p className={styles.license}>MIT licensed, no account</p>
        </div>
      </div>

      <HomeCanvas />
    </section>
  );
}
