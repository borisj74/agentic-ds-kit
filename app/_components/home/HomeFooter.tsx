import NextLink from "next/link";
import { Link } from "agentic-ds-kit";
import { FOOTER_COLUMNS } from "@/lib/home.sample";
import { NisthaLogo } from "../NisthaLogo";
import styles from "./Home.module.css";

/**
 * The footer: the wordmark with the version under it on the left, three columns of plain links on
 * the right, one of them for AI readers (llms.txt, MCP, AGENTS.md).
 */
export function HomeFooter({ version }: { version: string }) {
  return (
    <footer className={styles.footer} aria-label="Site">
      <div className={styles.footerBrand}>
        <NisthaLogo />
        <p className={styles.fine}>{`agentic-ds-kit ${version}, MIT licensed`}</p>
      </div>
      <div className={styles.footerColumns}>
        {FOOTER_COLUMNS.map((column, index) => (
          <nav key={column.label} className={styles.footerColumn} aria-labelledby={`footer-${index}`}>
            <h2 id={`footer-${index}`} className={styles.footerTitle}>
              {column.label}
            </h2>
            <ul className={styles.footerLinks}>
              {column.items.map((item) => (
                <li key={item.id}>
                  {item.href?.startsWith("/") ? (
                    <Link href={item.href} variant="standalone" linkAs={NextLink}>
                      {item.label}
                    </Link>
                  ) : (
                    <Link href={item.href ?? "#"} variant="standalone">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
