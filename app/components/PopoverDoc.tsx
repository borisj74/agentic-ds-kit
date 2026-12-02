"use client";

import { useState } from "react";
import { Button, Popover } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocNotes } from "./DocNotes";
import { DocTabList } from "./DocTabList";

const MASTER_CODE = `<Popover
  label="Share INV-1842"
  eyebrow="Billing · Invoices"
  title="Share INV-1842"
  trigger={<Button appearance="outline" mode="neutral">Share</Button>}
  footer={<Button appearance="solid" mode="primary" size="sm">Copy link</Button>}
>
  Anyone at Northwind with the link can view this invoice.
</Popover>`;

const TONE_CODE = `<Popover
  label="Sync paused"
  tone="warning"
  eyebrow="Integrations"
  title="Sync paused"
  trigger={<Button appearance="outline" mode="neutral">Status</Button>}
  footerStart={<Button appearance="outline" mode="neutral" size="sm" iconStart="MessageCircle">Ask</Button>}
  footer={<Button appearance="outline" mode="neutral" size="sm">Retry</Button>}
>
  Stripe stopped sending events at 09:40.
</Popover>`;

const PLACEMENT_CODE = `<Popover label="Placement top" placement="top" trigger={<Button appearance="outline" mode="neutral">Top</Button>}>
  <p>This panel opens above its trigger.</p>
</Popover>
<Popover label="Placement bottom" placement="bottom" trigger={<Button appearance="outline" mode="neutral">Bottom</Button>}>
  <p>This panel opens below its trigger.</p>
</Popover>
<Popover label="Placement left" placement="left" trigger={<Button appearance="outline" mode="neutral">Left</Button>}>
  <p>This panel opens to the left of its trigger.</p>
</Popover>
<Popover label="Placement right" placement="right" trigger={<Button appearance="outline" mode="neutral">Right</Button>}>
  <p>This panel opens to the right of its trigger.</p>
</Popover>`;

export function PopoverDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Popover</h2>
        <p className={styles.lede}>
          A panel anchored to a trigger. Click opens it. Escape and a click outside close it and
          return focus to the trigger.
        </p>
      </header>
      <section className={styles.master} aria-labelledby="popover-master">
        <div className={styles.masterHeader}>
          <h2 id="popover-master" className={styles.masterTitle}>Master</h2>
          <p className={styles.masterSummary}>Help text is HelpPopover. A menu of commands is DropdownMenu. A blocking step is Modal.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>
        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <Popover
                  label="Share INV-1842"
                  eyebrow="Billing · Invoices"
                  title="Share INV-1842"
                  trigger={<Button appearance="outline" mode="neutral">Share</Button>}
                  footer={<Button appearance="solid" mode="primary" size="sm">Copy link</Button>}
                >
                  Anyone at Northwind with the link can view this invoice.
                </Popover>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  The trigger is one focusable control. The panel is a dialog named by label. It
                  takes the same eyebrow, tone, title and footer as Modal. Focus moves to the first
                  field and Tab stays inside until Escape or a click outside.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With an action</h2>
              <div className={styles.exampleCanvas}>
                <Popover label="Invite" trigger={<Button appearance="outline" mode="neutral">Invite</Button>}>
                  <p>Send a link to the workspace.</p>
                </Popover>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Put short content in the panel. A decision that blocks the page is Modal.</p>
              </div>
              <CodeBlock code={'<Popover label="Invite" trigger={<Button appearance="outline" mode="neutral">Invite</Button>}>Send a link.</Popover>'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tone and footer</h2>
              <div className={styles.exampleCanvas}>
                <Popover
                  label="Sync paused"
                  tone="warning"
                  eyebrow="Integrations"
                  title="Sync paused"
                  trigger={<Button appearance="outline" mode="neutral">Status</Button>}
                  footerStart={<Button appearance="outline" mode="neutral" size="sm" iconStart="MessageCircle">Ask</Button>}
                  footer={<Button appearance="outline" mode="neutral" size="sm">Retry</Button>}
                >
                  Stripe stopped sending events at 09:40.
                </Popover>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  tone adds an icon and a status word before the eyebrow, so status is never colour
                  alone. Ask goes in footerStart.
                </p>
              </div>
              <CodeBlock code={TONE_CODE} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Placement</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Popover label="Placement top" placement="top" trigger={<Button appearance="outline" mode="neutral">Top</Button>}>
                    <p>This panel opens above its trigger.</p>
                  </Popover>
                  <Popover label="Placement bottom" placement="bottom" trigger={<Button appearance="outline" mode="neutral">Bottom</Button>}>
                    <p>This panel opens below its trigger.</p>
                  </Popover>
                  <Popover label="Placement left" placement="left" trigger={<Button appearance="outline" mode="neutral">Left</Button>}>
                    <p>This panel opens to the left of its trigger.</p>
                  </Popover>
                  <Popover label="Placement right" placement="right" trigger={<Button appearance="outline" mode="neutral">Right</Button>}>
                    <p>This panel opens to the right of its trigger.</p>
                  </Popover>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Click each trigger to see its side. Keep bottom by default; pick top near the page end
                  and left or right for a trigger at a page edge. It flips when there is no room.
                </p>
              </div>
              <CodeBlock code={PLACEMENT_CODE} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
