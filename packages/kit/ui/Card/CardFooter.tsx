import type { ReactNode } from "react";
import { cx } from "../shared/cx";
import styles from "./CardFooter.module.css";

/**
 * Internal: the footer row Card draws under its divider, shared with Scorecard so both keep one look.
 * `start` sits on the left (Ask, an icon action); `end` is right-aligned (actions, a link).
 * Not exported from the package: use Card `actions` / `onAsk` or Scorecard `footer`.
 */
export function CardFooter({ start, end, className }: { start?: ReactNode; end?: ReactNode; className?: string }) {
  return (
    <footer className={cx(styles.footer, className)}>
      {start}
      {end ? <div className={styles.footerActions}>{end}</div> : null}
    </footer>
  );
}
