"use client";

import { LogoStrip, type LogoStripLogo } from "agentic-ds-kit";
import { MARKS, Wordmark } from "./LogoStripDemo.marks";
import styles from "./LogoStripDemo.module.css";

/** 24 real wordmarks from svgl, in currentColor, so they take the block's muted text colour. */
const LOGOS: LogoStripLogo[] = MARKS.map((mark) => ({ name: mark.name, logo: <Wordmark mark={mark} /> }));

/**
 * LogoStrip as on Paper (A Tidy): one centred heading over two rows of 12 that drift in opposite
 * directions, centred on the preview page.
 */
export function LogoStripDemo() {
  return (
    <LogoStrip
      className={styles.centred}
      title="Over 2,000 teams run their agents with us"
      logos={LOGOS}
      rows={2}
      align="center"
    />
  );
}
