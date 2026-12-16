"use client";

import NextLink from "next/link";
import type { ReactNode } from "react";
import { CodeSnippet, Link, Tabs } from "agentic-ds-kit";
import { AUDIENCES, FIRST_PROMPT, INSTALL_COMMAND, type AudienceId } from "@/lib/home.sample";
import review from "@/lib/home-review.sample.json";
import { ScaledFrame } from "../PatternPreview";
import { useHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

function Demo({ id }: { id: AudienceId }) {
  const mode = useHomeMode();

  if (id === "designers") {
    return (
      <div className={styles.pair}>
        <ScaledFrame src="/frame/screens/settings-preferences?mode=light" title="Settings screen, light" interactive={false} crop={0.5} />
        <ScaledFrame src="/frame/screens/settings-preferences?mode=dark" title="Settings screen, dark" interactive={false} crop={0.5} />
      </div>
    );
  }

  if (id === "engineers") {
    return (
      <CodeSnippet
        title="Terminal"
        language="bash"
        wrap
        code={[INSTALL_COMMAND, "cd my-app", "npx agentic-ds-kit add dashboard", `${review.command}\n# Contract fit: ${review.score.value}`].join("\n")}
      />
    );
  }

  return (
    <div className={styles.stack}>
      <CodeSnippet title="Prompt" code={FIRST_PROMPT} wrap />
      <ScaledFrame src={`/frame/patterns/dashboard?mode=${mode}`} title="Dashboard pattern" interactive={false} crop={0.5} />
    </div>
  );
}

function Panel({ id }: { id: AudienceId }): ReactNode {
  const audience = AUDIENCES.find((item) => item.id === id)!;
  return (
    <div className={styles.panel}>
      <div className={styles.panelText}>
        <h3 className={styles.panelTitle}>{audience.headline}</h3>
        <ul className={styles.points}>
          {audience.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <Link href={audience.cta.href} linkAs={NextLink} variant="standalone">
          {audience.cta.label}
        </Link>
      </div>
      <div className={styles.panelDemo}>
        <Demo id={id} />
      </div>
    </div>
  );
}

/** Who it's for: one tab per audience. Each panel swaps its headline, points, demo and call to action. */
export function HomeAudience() {
  return (
    <section className={styles.section} aria-labelledby="audience-title">
      <div className={styles.head}>
        <h2 id="audience-title" className={styles.title}>
          Built for the whole team, not only the person at the terminal
        </h2>
      </div>
      <div>
        <Tabs
          ariaLabel="Audience"
          size="lg"
          defaultValue="designers"
          items={AUDIENCES.map((audience) => ({ id: audience.id, label: audience.label, content: <Panel id={audience.id} /> }))}
        />
      </div>
    </section>
  );
}
