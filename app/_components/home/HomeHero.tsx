"use client";

import { useRouter } from "next/navigation";
import { Button, CodeSnippet, TextReveal } from "agentic-ds-kit";
import { ChatGptMark, ClaudeMark, CursorMark } from "../ToolLogos";
import { INSTALL_COMMAND } from "@/lib/home.sample";
import styles from "./Home.module.css";

/** The agents the hero names, each with its mark (from ToolLogos; Codex uses the OpenAI mark). */
const AGENTS = [
  { name: "Claude Code", Mark: ClaudeMark },
  { name: "Cursor", Mark: CursorMark },
  { name: "Codex", Mark: ChatGptMark },
];

/**
 * Hero: the promise (its second line muted), the agents it works with, the init command as one
 * slim kit CodeSnippet to copy and one way in. The kit Button has no link form, so Get started
 * navigates with the router. The headline paints at once (TextReveal is CSS only); the agents line
 * fades in after it, CSS only too. Nothing waits on JS.
 */
export function HomeHero() {
  const router = useRouter();

  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.heroCopy}>
        <h1 id="home-title" className={styles.heroTitle}>
          <span className={styles.heroLine}>
            <TextReveal as="span">A free design system your agent reads,</TextReveal>
          </span>{" "}
          <span className={`${styles.heroLine} ${styles.heroLineMuted}`}>
            <TextReveal as="span">then builds with</TextReveal>
          </span>
        </h1>
        <div className={styles.heroEnter}>
          <WorksWith />
        </div>
        <div className={styles.heroInstall}>
          <CodeSnippet code={INSTALL_COMMAND} ariaLabel="Install command" wrap />
        </div>
        <div className={styles.actions}>
          <Button size="lg" iconEnd="ArrowRight" onClick={() => router.push("/get-started")}>
            Get started
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Who builds with it: one quiet line, in the hero and again under the screen canvas. */
function WorksWith() {
  return (
    <div>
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
