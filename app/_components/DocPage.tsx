import styles from "./DocPage.module.css";

/**
 * The shared docs page wrapper: one padding for every page, and content that fills the panel with
 * no max width. `className` styles the content column (its grid, gap or container query), never
 * the inset.
 */
export function DocPage({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={className ? `${styles.content} ${className}` : styles.content}>{children}</div>
    </div>
  );
}
