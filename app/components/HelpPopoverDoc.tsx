"use client";

import { useState } from "react";
import { Button } from "agentic-ds-kit";
import { Field } from "agentic-ds-kit";
import { HelpPopover } from "agentic-ds-kit";
import { Input } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const HELP =
  "We use this date on the PDF. It does not change when payment is recorded.";

const MASTER_CODE = `<HelpPopover title="Invoice date" content="${HELP}" placement="bottom">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
</HelpPopover>`;

export function HelpPopoverDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>HelpPopover</h2>
        <p className={styles.lede}>
          A small help panel: optional title plus one to three short sentences. Hover or focus
          shows it; click or tap pins it. Not Tooltip. Not Field hint. Not Modal.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="helppopover-master">
        <div className={styles.masterHeader}>
          <h2 id="helppopover-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Hover, focus, or click the help control. The panel opens below it.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <HelpPopover title="Invoice date" content={HELP} placement="bottom">
                  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
                </HelpPopover>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use HelpPopover for a sentence or two of optional explanation. Tooltip is a
                  one-line name. Popover holds fields or actions. Field hint stays visible. Escape
                  closes only the help panel, never the Popover or Modal it sits in.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Body only</h2>
              <div className={styles.exampleCanvas}>
                <HelpPopover content="Turn this on to email a receipt after each payment.">
                  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
                </HelpPopover>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Omit title when the trigger already names the topic.</p>
              </div>
              <CodeBlock
                code={`<HelpPopover content="Turn this on to email a receipt after each payment.">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
</HelpPopover>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Placement</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <HelpPopover content="Opens above the control." placement="top">
                    <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens above" />
                  </HelpPopover>
                  <HelpPopover content="Opens below the control." placement="bottom">
                    <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens below" />
                  </HelpPopover>
                  <HelpPopover content="Opens to the left of the control." placement="left">
                    <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens left" />
                  </HelpPopover>
                  <HelpPopover content="Opens to the right of the control." placement="right">
                    <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens right" />
                  </HelpPopover>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Hover each control to see its side. Keep bottom by default; pick top near the page
                  end and left or right beside a label in a tight row. It flips when there is no room.
                </p>
              </div>
              <CodeBlock
                code={`<HelpPopover content="Opens above the control." placement="top">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens above" />
</HelpPopover>
<HelpPopover content="Opens below the control." placement="bottom">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens below" />
</HelpPopover>
<HelpPopover content="Opens to the left of the control." placement="left">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens left" />
</HelpPopover>
<HelpPopover content="Opens to the right of the control." placement="right">
  <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help, opens right" />
</HelpPopover>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With Field</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={{ maxWidth: "20rem" }}>
                  <Field label="Invoice date" htmlFor="help-invoice-date" help={HELP}>
                    <Input id="help-invoice-date" placeholder="2026-09-20" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Field help sits beside the label. hint stays under the control for required
                  instructions.
                </p>
              </div>
              <CodeBlock
                code={`<Field label="Invoice date" htmlFor="invoice-date" help="${HELP}">
  <Input id="invoice-date" />
</Field>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
