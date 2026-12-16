"use client";

import { useState } from "react";
import { HeaderCell } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

export function HeaderCellDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>HeaderCell</h2>
        <p className={styles.lede}>
          Column title for DataTable. Optional select-all checkbox. Cell is the body.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="headercell-master">
        <div className={styles.masterHeader}>
          <h2 id="headercell-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>A medium column title, framed so its edges read. Variants shows select all, sortable and number columns.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={`${styles.previewRow} ${styles.previewCell}`}>
                    <HeaderCell size="md" label="Name" />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use in a th. DataTable already does. Body cells are Cell. Do not invent a local
                  header.
                </p>
              </div>
              <CodeBlock code={'<HeaderCell size="md" label="Name" />'} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Label</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                    <HeaderCell label="Name" size="md" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Default column title. Muted label type.</p>
              </div>
              <CodeBlock code={'<HeaderCell label="Name" size="md" />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Select all</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                    <HeaderCell checkbox size="md" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Checkbox only. Kit Checkbox, unlabeled, aria-label Select all rows.
                </p>
              </div>
              <CodeBlock code={"<HeaderCell checkbox size=\"md\" />"} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sortable</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                    <HeaderCell label="Name" size="md" sortable sort="asc" />
                    <HeaderCell label="Updated" size="md" sortable sort="desc" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  DataTable sets sortable on a column. Click cycles asc, desc, off. Use asc for A to Z
                  or oldest first, desc for newest or largest first.
                </p>
              </div>
              <CodeBlock code={'<HeaderCell label="Name" size="md" sortable sort="asc" />\n<HeaderCell label="Updated" size="md" sortable sort="desc" />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                    <HeaderCell label="Name" size="sm" />
                    <HeaderCell label="Name" size="md" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Match the table density. Use sm for compact tables with many rows, md for the rest.
                </p>
              </div>
              <CodeBlock code={'<HeaderCell label="Name" size="sm" />\n<HeaderCell label="Name" size="md" />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Number column</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                    <HeaderCell label="Projects" size="md" align="end" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>align end for numeric columns.</p>
              </div>
              <CodeBlock code={'<HeaderCell label="Projects" size="md" align="end" />'} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
