"use client";

import { useState } from "react";
import { Button } from "agentic-ds-kit";
import { Tooltip } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MASTER_CODE = `<Tooltip content="Export includes all projects" placement="top">
  <Button appearance="outline" mode="neutral" size="sm">Export</Button>
</Tooltip>`;

export function TooltipDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Tooltip</h2>
        <p className={styles.lede}>
          A short name for a control on hover or focus. On touch a tap pins it. It flips to the
          other side when there is no room and stays on screen.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="tooltip-master">
        <div className={styles.masterHeader}>
          <h2 id="tooltip-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Hover or focus the trigger. The tooltip sits on top and flips when there is no room.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <Tooltip content="Export includes all projects" placement="top">
                  <Button appearance="outline" mode="neutral" size="sm">
                    Export
                  </Button>
                </Tooltip>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Tooltip names a control in a few words. HelpPopover explains it in one to three
                  sentences. Popover holds fields or actions. Do not put links or buttons in a
                  Tooltip.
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
                  <Tooltip content="Shown above" placement="top">
                    <Button appearance="outline" mode="neutral" size="sm">Top</Button>
                  </Tooltip>
                  <Tooltip content="Shown below" placement="bottom">
                    <Button appearance="outline" mode="neutral" size="sm">Bottom</Button>
                  </Tooltip>
                  <Tooltip content="Shown on the left" placement="left">
                    <Button appearance="outline" mode="neutral" size="sm">Left</Button>
                  </Tooltip>
                  <Tooltip content="Shown on the right" placement="right">
                    <Button appearance="outline" mode="neutral" size="sm">Right</Button>
                  </Tooltip>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Hover or focus each button. top is the default. Pick bottom under a top bar, and left or
                  right beside a side rail or a table edge. It still flips when there is no room.
                </p>
              </div>
              <CodeBlock
                code={`<Tooltip content="Shown above" placement="top">
  <Button appearance="outline" mode="neutral" size="sm">Top</Button>
</Tooltip>
<Tooltip content="Shown below" placement="bottom">
  <Button appearance="outline" mode="neutral" size="sm">Bottom</Button>
</Tooltip>
<Tooltip content="Shown on the left" placement="left">
  <Button appearance="outline" mode="neutral" size="sm">Left</Button>
</Tooltip>
<Tooltip content="Shown on the right" placement="right">
  <Button appearance="outline" mode="neutral" size="sm">Right</Button>
</Tooltip>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Icon trigger</h2>
              <div className={styles.exampleCanvas}>
                <Tooltip content="More options">
                  <Button appearance="ghost" mode="neutral" size="sm" iconStart="MoreHorizontal" ariaLabel="More options" />
                </Tooltip>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Icon-only triggers need an accessible name. The tooltip supplements; it does not
                  replace the label.
                </p>
              </div>
              <CodeBlock
                code={`<Tooltip content="More options">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="MoreHorizontal" ariaLabel="More options" />
</Tooltip>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
