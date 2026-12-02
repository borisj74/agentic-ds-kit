"use client";

import { useState } from "react";
import { Button } from "agentic-ds-kit";
import { Divider } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const actionCode = '<Button appearance="ghost" mode="neutral" size="sm" iconStart="Plus">Add item</Button>';

const verticalRow = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-inline-md)",
  color: "var(--text-secondary)",
  fontSize: "var(--type-size-body-sm)",
} as const;

export function DividerDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Divider</h2>
        <p className={styles.lede}>
          Thin rule between groups of content, with an optional label or action on the line. Not a spacer. Not a
          container border.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="divider-master">
        <div className={styles.masterHeader}>
          <h2 id="divider-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            A faint horizontal rule with the label or in the centre. Variants shows tone, alignment, an action and vertical.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewFill}>
                  <Divider label="or" />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Plain horizontal renders an hr. Vertical renders role=separator with aria-orientation. With a label
                  or action, the line halves are decorative and the label is plain text. Use space tokens for
                  whitespace, not a Divider.
                </p>
              </div>
              <CodeBlock code={'<Divider label="or" />'} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Plain</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <Divider />
                  <Divider tone="default" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Faint is the default between groups on one surface. Default tone is stronger, for when faint gets
                  lost on a muted surface.
                </p>
              </div>
              <CodeBlock code={['<Divider />', '<Divider tone="default" />'].join("\n")} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With label</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <Divider label="or" />
                  <Divider label="Older" align="start" />
                  <Divider label="Today" align="end" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  A word or two on the line, like an &quot;or&quot; between sign-in methods. Align moves it to the start or
                  end.
                </p>
              </div>
              <CodeBlock
                code={['<Divider label="or" />', '<Divider label="Older" align="start" />', '<Divider label="Today" align="end" />'].join(
                  "\n",
                )}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With action</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <Divider
                    action={
                      <Button appearance="ghost" mode="neutral" size="sm" iconStart="Plus">
                        Add item
                      </Button>
                    }
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  One kit Button (tertiary, sm) on the line, e.g. to insert between list sections or show more.
                </p>
              </div>
              <CodeBlock
                code={`import { Button, Divider } from "agentic-ds-kit";

<Divider
  action={${actionCode}}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Vertical</h2>
              <div className={styles.exampleCanvas}>
                <div style={verticalRow}>
                  <span>Draft</span>
                  <Divider orientation="vertical" />
                  <span>Edited 2h ago</span>
                  <Divider orientation="vertical" />
                  <span>3 comments</span>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Between items in a flex row (metadata, toolbar). It stretches to the row height. No label.
                </p>
              </div>
              <CodeBlock
                code={`<div style={{ display: "flex", alignItems: "center", gap: "var(--space-inline-md)" }}>
  <span>Draft</span>
  <Divider orientation="vertical" />
  <span>Edited 2h ago</span>
</div>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
