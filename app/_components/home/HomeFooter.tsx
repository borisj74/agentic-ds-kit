import { CodeSnippet, LinkList } from "agentic-ds-kit";
import { FOOTER_COLUMNS, INSTALL_COMMAND } from "@/lib/home.sample";
import { NisthaLogo } from "../NisthaLogo";
import { HomeInverse } from "./HomeTheme";
import styles from "./Home.module.css";

/** Closing band: one dark block with the install line again. */
export function HomeClosing() {
  return (
    <HomeInverse className={styles.band}>
      <section className={styles.closing} aria-labelledby="closing-title">
        <h2 id="closing-title" className={styles.title}>
          Start with one component
        </h2>
        <p className={styles.sub}>MIT, no account, no email. One command makes a new app with the kit in it.</p>
        <div className={styles.install}>
          <CodeSnippet language="bash" code={INSTALL_COMMAND} ariaLabel="Install command, again" />
        </div>
      </section>
    </HomeInverse>
  );
}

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
