import { LinkList } from "agentic-ds-kit";
import { FOOTER_COLUMNS } from "@/lib/home.sample";
import { NisthaLogo } from "../NisthaLogo";
import styles from "./Home.module.css";

/** The footer: the wordmark, then three link columns, one of them for AI readers (llms.txt, MCP, AGENTS.md). */
export function HomeFooter({ version }: { version: string }) {
  return (
    <footer className={styles.footer} aria-label="Site">
      <div className={styles.footerBrand}>
        <NisthaLogo />
        <p className={styles.fine}>{`agentic-ds-kit ${version}, MIT licensed`}</p>
      </div>
      {FOOTER_COLUMNS.map((column, index) => (
        <nav key={column.label} className={styles.footerColumn} aria-labelledby={`footer-${index}`}>
          <h2 id={`footer-${index}`} className={styles.footerTitle}>
            {column.label}
          </h2>
          <LinkList label={column.label} items={column.items} />
        </nav>
      ))}
    </footer>
  );
}
