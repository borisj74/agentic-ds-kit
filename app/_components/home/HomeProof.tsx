"use client";

import { CodeSnippet, ListView, Scorecard } from "agentic-ds-kit";
import { MCP_TOOLS } from "@/lib/home.sample";
import review from "@/lib/home-review.sample.json";
import inspect from "@/lib/home-inspect.sample.json";
import styles from "./Home.module.css";

/**
 * Agents that follow the system: real CLI output from this page (review --score and inspect, saved
 * in lib/home-*.sample.json) and the MCP tools an agent calls, in three cells split by hairlines.
 * No invented numbers.
 */
export function HomeProof() {
  const levels = inspect.levels.map((group) => ({
    id: group.level,
    primary: `${group.count} ${group.level} uses`,
    secondary: group.pieces
      .slice(0, 4)
      .map((piece) => piece.name)
      .join(", "),
  }));

  return (
    <section className={styles.section} aria-labelledby="proof-title">
      <div className={styles.head}>
        <h2 id="proof-title" className={styles.title}>
          Checked, not just shipped
        </h2>
        <p className={styles.sub}>Agents that follow the system. The same tools your agent runs, pointed at this page.</p>
      </div>
      <div className={styles.cells}>
        <div className={styles.cell}>
          <h3 className={styles.cellTitle}>review --score</h3>
          <Scorecard
            label="Contract fit"
            value={String(review.score.value)}
            hint={`${review.score.kitElements} kit elements, ${review.score.otherElements} others, ${review.errors} errors, ${review.warnings} warnings`}
          />
          <CodeSnippet ariaLabel="Review command" language="bash" code={review.command} wrap />
        </div>
        <div className={styles.cell}>
          <h3 className={styles.cellTitle}>inspect</h3>
          <p className={styles.cellText}>{`${inspect.total} kit pieces, ${inspect.distinct} different, on the running page.`}</p>
          <ListView label="Kit pieces by level" size="sm" items={levels} />
          <CodeSnippet ariaLabel="Inspect command" language="bash" code={inspect.command} wrap />
        </div>
        <div className={styles.cell}>
          <h3 className={styles.cellTitle}>MCP tools</h3>
          <p className={styles.cellText}>What an agent calls before and after it writes UI.</p>
          <ListView label="MCP tools" size="sm" items={MCP_TOOLS} />
        </div>
      </div>
    </section>
  );
}
