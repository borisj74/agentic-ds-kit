"use client";

import { useState } from "react";
import { Avatar } from "agentic-ds-kit";
import { Button } from "agentic-ds-kit";
import { HoverCard } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import card from "./HoverCardDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

function CustomerCard() {
  return (
    <span className={card.card}>
      <Avatar name="Northwind Traders" shape="square" size="md" />
      <span className={card.text}>
        <span className={card.name}>Northwind Traders</span>
        <span className={card.meta}>3 open invoices · $2,400 overdue</span>
      </span>
    </span>
  );
}

const MASTER_CODE = `<HoverCard content={<CustomerCard />}>
  <Button appearance="ghost" mode="neutral" size="sm">Northwind Traders</Button>
</HoverCard>`;

export function HoverCardDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>HoverCard</h2>
        <p className={styles.lede}>
          A read-only preview of what a trigger points to, on hover or focus. It fades and rises in.
          Not Tooltip. Not HelpPopover. Not Popover.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="hovercard-master">
        <div className={styles.masterHeader}>
          <h2 id="hovercard-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>Hover or focus the customer. Enter or Space toggles the card; Escape closes it.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <HoverCard content={<CustomerCard />}>
                  <Button appearance="ghost" mode="neutral" size="sm">
                    Northwind Traders
                  </Button>
                </HoverCard>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use HoverCard to preview a citation, a mention or a record without leaving the text. Keep it
                  read-only: no buttons, links or fields (use Popover for those). On touch the first tap pins
                  it; the trigger&apos;s own click runs on the next tap. CitedAnswer composes it for its marks.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Placement</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  {(["top", "bottom", "left", "right"] as const).map((side) => (
                    <HoverCard key={side} placement={side} content={<CustomerCard />}>
                      <Button appearance="outline" mode="neutral" size="sm">
                        {side}
                      </Button>
                    </HoverCard>
                  ))}
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  top by default. It flips when there is no room and rises from its trigger&apos;s side.
                </p>
              </div>
              <CodeBlock code={`<HoverCard placement="bottom" content={<CustomerCard />}>…</HoverCard>`} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
