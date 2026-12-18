"use client";

import { useRouter } from "next/navigation";
import { Button } from "agentic-ds-kit";
import styles from "./Home.module.css";

/**
 * Closing: a quiet last word on the page background, no band. The heading, one line and two ways
 * in. The install command already runs in the hero, so it isn't repeated here. The kit Button has
 * no link form, so both actions navigate with the router.
 */
export function HomeClosing() {
  const router = useRouter();

  return (
    <section className={styles.closing} aria-labelledby="closing-title">
      <h2 id="closing-title" className={`${styles.title} ${styles.titleH3}`}>
        Start from a whole screen
      </h2>
      <p className={styles.sub}>MIT, no account, no email. Pick a screen and your agent builds from there</p>
      <div className={styles.actions}>
        <Button size="lg" iconEnd="ArrowRight" onClick={() => router.push("/get-started")}>
          Get started
        </Button>
        <Button size="lg" appearance="outline" mode="neutral" onClick={() => router.push("/screens")}>
          Browse screens
        </Button>
      </div>
    </section>
  );
}
