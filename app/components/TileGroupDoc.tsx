"use client";

import { useState } from "react";
import { Badge, TileGroup } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const PLANS = [
  { value: "starter", title: "Starter", description: "For drafts and one seat.", meta: "$12" },
  { value: "pro", title: "Pro", description: "For a small team that ships weekly.", meta: "$29" },
  { value: "scale", title: "Scale", description: "SSO and a shared workspace.", meta: "$79", disabled: true },
];

const PLAN_PICKER = [
  { value: "solo", title: "Solo", description: "One seat, every core feature.", meta: "$10/mo" },
  {
    value: "team",
    title: "Team",
    description: "Up to ten seats and shared runs.",
    meta: (
      <>
        <Badge size="sm" tone="highlight">
          Popular
        </Badge>{" "}
        $29/mo
      </>
    ),
  },
  { value: "business", title: "Business", description: "SSO, audit log and priority support.", meta: "$79/mo" },
];

const ADD_ONS = [
  { value: "seats", title: "Extra seats", description: "Five more people on the plan.", meta: "$15/mo" },
  { value: "storage", title: "More storage", description: "100 GB for files and run logs.", meta: "$8/mo" },
  { value: "support", title: "Priority support", description: "Replies within four hours.", meta: "$20/mo" },
];

export function TileGroupDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [single, setSingle] = useState("pro");

  const code = `<TileGroup\n  ariaLabel="Plan"\n  selection="single"\n  value="${single}"\n  onChange={() => {}}\n  items={plans}\n/>`;

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>TileGroup</h2>
        <p className={styles.lede}>
          Selectable cards for a plan or a set of options. Title, description, and a price slot.
          Single or multi select, with checked and disabled tiles.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="tile-master">
        <div className={styles.masterHeader}>
          <h2 id="tile-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Single select with Pro checked and Scale disabled. Pick a plan; arrow keys move through the tiles.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <TileGroup
                  ariaLabel="Plan"
                  selection="single"
                  items={PLANS}
                  value={single}
                  onChange={setSingle}
                />
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Single select is a radiogroup. Multi select is a checkbox group. meta is the
                  price slot. A disabled item stays visible and cannot be checked. Focus shows the
                  shared canvas-plus-ring, the same as Button and Input.
                </p>
              </div>
              <CodeBlock code={code} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Uncontrolled</h2>
              <div className={styles.exampleCanvas}>
                <TileGroup ariaLabel="Plan" defaultValue="starter" items={PLANS} />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  defaultValue seeds the checked tile. Omit value when the group should own the state.
                </p>
              </div>
              <CodeBlock code={'<TileGroup ariaLabel="Plan" defaultValue="starter" items={plans} />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Multiple</h2>
              <div className={styles.exampleCanvas}>
                <TileGroup ariaLabel="Add-ons" selection="multiple" defaultValue={["seats", "support"]} items={ADD_ONS} />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  selection=&quot;multiple&quot; turns the group into checkboxes, so any number of tiles can
                  be checked. Use it for add-ons or features; keep single for a plan where only one fits.
                </p>
              </div>
              <CodeBlock
                code={
                  '<TileGroup ariaLabel="Add-ons" selection="multiple" defaultValue={["seats", "support"]} items={[\n  { value: "seats", title: "Extra seats", description: "Five more people on the plan.", meta: "$15/mo" },\n  { value: "storage", title: "More storage", description: "100 GB for files and run logs.", meta: "$8/mo" },\n  { value: "support", title: "Priority support", description: "Replies within four hours.", meta: "$20/mo" },\n]} />'
                }
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Plan picker with a badge</h2>
              <div className={styles.exampleCanvas}>
                <TileGroup ariaLabel="Plan" defaultValue="team" items={PLAN_PICKER} />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  meta takes a node, so a kit Badge such as Popular can sit before the price. Keep
                  the price in text; the badge only highlights.
                </p>
              </div>
              <CodeBlock
                code={
                  '<TileGroup ariaLabel="Plan" defaultValue="team" items={[\n  { value: "solo", title: "Solo", description: "One seat, every core feature.", meta: "$10/mo" },\n  { value: "team", title: "Team", description: "Up to ten seats and shared runs.", meta: <><Badge size="sm" tone="highlight">Popular</Badge> $29/mo</> },\n]} />'
                }
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
