"use client";

import { useState } from "react";
import { FilterButton } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

function masterCode(open: boolean) {
  const lines = ["<FilterButton", "  count={2}"];
  if (open) lines.push("  open");
  lines.push("  onClick={() => {}}", ">", "  Status", "</FilterButton>");
  return lines.join("\n");
}

export function FilterButtonDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [open, setOpen] = useState(false);
  const [statusOn, setStatusOn] = useState(true);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>FilterButton</h2>
        <p className={styles.lede}>
          Filter chip for lists and tables. Same chrome as a secondary Button. Applied shows a kit Count
          in ink. With onToggle the name turns the filter on or off. Not Button. Not Badge.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="filterbutton-master">
        <div className={styles.masterHeader}>
          <h2 id="filterbutton-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Status filter with two values applied. Click it to open. Variants shows the other states.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <FilterButton
                  count={2}
                  open={open}
                  onClick={() => setOpen((current) => !current)}
                >
                  Status
                </FilterButton>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Pass count for applied values. Do not write the number into the label. Compose kit
                  Count; do not invent a split button.
                </p>
              </div>
              <CodeBlock code={masterCode(open)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>No filters</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <FilterButton>Status</FilterButton>
                  <FilterButton>Owner</FilterButton>
                  <FilterButton>Date</FilterButton>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>The quiet default before anything is picked.</p>
              </div>
              <CodeBlock
                code={'<FilterButton>Status</FilterButton>\n<FilterButton>Owner</FilterButton>\n<FilterButton>Date</FilterButton>'}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Applied</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <FilterButton count={1}>Status</FilterButton>
                  <FilterButton count={3}>Owner</FilterButton>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Same secondary chrome when applied. Count shows how many, in the primary colour.</p>
              </div>
              <CodeBlock code={'<FilterButton count={1}>Status</FilterButton>\n<FilterButton count={3}>Owner</FilterButton>'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <FilterButton size="sm">Status</FilterButton>
                  <FilterButton size="md">Status</FilterButton>
                  <FilterButton size="lg">Status</FilterButton>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Match the size of the controls beside it. Use sm in dense table toolbars, md for most
                  lists and lg next to large inputs.
                </p>
              </div>
              <CodeBlock
                code={
                  '<FilterButton size="sm">Status</FilterButton>\n<FilterButton size="md">Status</FilterButton>\n<FilterButton size="lg">Status</FilterButton>'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Value and on/off</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <FilterButton
                    size="sm"
                    value="Pending"
                    toggle={statusOn ? "on" : "off"}
                    onToggle={() => setStatusOn((current) => !current)}
                  >
                    Status
                  </FilterButton>
                  <FilterButton size="sm" count={2} toggle="off" onToggle={() => {}}>
                    Owner
                  </FilterButton>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  A set filter shows its value. With onToggle the name turns it on or off; off is dashed
                  and keeps the value.
                </p>
              </div>
              <CodeBlock
                code={
                  '<FilterButton size="sm" value="Pending" toggle="on" onToggle={toggleStatus}>Status</FilterButton>\n<FilterButton size="sm" count={2} toggle="off" onToggle={toggleOwner}>Owner</FilterButton>'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>No dropdown</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <FilterButton size="sm" hasDropdown={false}>
                    Overdue
                  </FilterButton>
                  <FilterButton size="sm" hasDropdown={false} toggle="on">
                    Overdue
                  </FilterButton>
                  <FilterButton size="sm" hasDropdown={false} toggle="off">
                    Overdue
                  </FilterButton>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  A plain on/off chip for a filter with nothing to pick, like Overdue.
                </p>
              </div>
              <CodeBlock
                code={
                  '<FilterButton size="sm" hasDropdown={false}>Overdue</FilterButton>\n<FilterButton size="sm" hasDropdown={false} toggle="on">Overdue</FilterButton>'
                }
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
