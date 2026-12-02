import { cx } from "./cx";
import styles from "./statusDot.module.css";

/** Tone of the internal status dot. Same values as Tag `dot` and DropdownMenu item `dot`. */
export type StatusDotTone = "neutral" | "success" | "warning" | "danger" | "info";

/**
 * Internal, not exported from the kit: the 8px status dot Tag and DropdownMenu share.
 * Always aria-hidden; the text next to it says the state.
 */
export function StatusDot({ tone, className }: { tone: StatusDotTone; className?: string }) {
  return <span className={cx(styles.dot, styles[tone], className)} aria-hidden />;
}
