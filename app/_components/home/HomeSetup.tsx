"use client";

import { CodeSnippet, Tabs } from "agentic-ds-kit";
import { FIRST_PROMPT, SETUP_TABS } from "@/lib/home.sample";
import { HomeInverse } from "./HomeTheme";
import styles from "./Home.module.css";

const STEP_TITLES = ["Install", "Connect the MCP server", "Paste a first prompt"];

/**
 * Set up in three steps, on a dark band: one tab per agent, three numbered steps, and the kit
 * CodeSnippet's copy button on every command.
 */
export function HomeSetup() {
  return (
    <HomeInverse className={styles.band}>
      <section className={styles.setup} aria-labelledby="setup-title">
        <div className={styles.head}>
          <h2 id="setup-title" className={styles.title}>
            Set up in three steps
          </h2>
          <p className={styles.sub}>Install, connect, ask. Pick your agent.</p>
        </div>
        <div>
          <Tabs
            ariaLabel="Coding agent"
            defaultValue="claude"
            items={SETUP_TABS.map((tab) => {
              const codes = [
                { code: tab.install, language: "bash" },
                { code: tab.connect.code, language: tab.connect.language },
                { code: FIRST_PROMPT, language: undefined },
              ];
              return {
                id: tab.id,
                label: tab.label,
                content: (
                  <ol className={styles.steps}>
                    {codes.map((step, index) => (
                      <li key={STEP_TITLES[index]} className={styles.step}>
                        <span className={styles.stepNumber} aria-hidden="true">
                          {index + 1}
                        </span>
                        <h3 className={styles.stepTitle}>{STEP_TITLES[index]}</h3>
                        <CodeSnippet ariaLabel={`${tab.label}: ${STEP_TITLES[index]}`} language={step.language} code={step.code} wrap />
                      </li>
                    ))}
                  </ol>
                ),
              };
            })}
          />
        </div>
      </section>
    </HomeInverse>
  );
}
