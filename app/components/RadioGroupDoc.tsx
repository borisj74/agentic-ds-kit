"use client";

import { useState } from "react";
import { RadioGroup } from "agentic-ds-kit";
import type { RadioGroupSize } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { ControlsPanel, SizeControl, SwitchControl } from "./ControlsPanel";

const SIZES: RadioGroupSize[] = ["sm", "md", "lg"];
const PLAN = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Studio Pro" },
];
const PREVIEW = { maxWidth: "20rem", width: "100%", marginInline: "auto" } as const;
const CARD_PREVIEW = { maxWidth: "var(--grid-width-sm)", width: "100%", marginInline: "auto" } as const;

const ASSIGNEES = [
  { value: "maya", label: "Maya Chen", description: "maya@northwind.dev", avatar: { src: "/faces/maya-chen.jpg" } },
  { value: "jordan", label: "Jordan Lee", description: "jordan@northwind.dev", avatar: { src: "/faces/jordan-lee.jpg" } },
  { value: "iris", label: "Iris Okafor", description: "iris@northwind.dev", avatar: { initials: "IO" } },
];

const PAYMENT = [
  {
    value: "credit",
    label: "Workspace credit",
    description: "$240 left",
    avatar: { src: "/brand/app-icon-512.svg", shape: "square" as const },
  },
  {
    value: "business",
    label: "Business card ending 4242",
    description: "Expires 06/28",
    avatar: { initials: "BC", shape: "square" as const },
    badge: "Default",
  },
  {
    value: "personal",
    label: "Personal card ending 1881",
    description: "Expired 01/26",
    avatar: { initials: "PC", shape: "square" as const },
    disabled: true,
  },
];

const NOTIFY = [
  { value: "all", label: "Everything", description: "Every run, comment and mention.", icon: "Bell" },
  { value: "mentions", label: "Mentions only", description: "When someone names you.", icon: "MessageCircle" },
  { value: "none", label: "Nothing", description: "Check the inbox yourself.", icon: "Moon" },
];

function masterCode(size: RadioGroupSize, error: boolean, disabled: boolean) {
  const lines = [
    "<RadioGroup",
    '  name="plan"',
    '  legend="Plan"',
    `  size="${size}"`,
    '  value="pro"',
  ];
  if (error) lines.push('  error="Select a plan to continue."');
  if (disabled) lines.push("  disabled");
  lines.push("  options={plan}", "  onChange={() => {}}", "/>");
  return lines.join("\n");
}

export function RadioGroupDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [size, setSize] = useState<RadioGroupSize>("lg");
  const [plan, setPlan] = useState("pro");
  const [error, setError] = useState(false);
  const [disabled, setDisabled] = useState(false);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>RadioGroup</h2>
        <p className={styles.lede}>
          Single-select choices for settings and forms. Each in lg, md, and sm. One piece. Not a
          Radio cousin.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="radio-master">
        <div className={styles.masterHeader}>
          <h2 id="radio-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Toggle size and states to preview every RadioGroup combination.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewFill} style={PREVIEW}>
                  <RadioGroup
                    name="plan-master"
                    legend="Plan"
                    size={size}
                    options={PLAN}
                    value={plan}
                    onChange={setPlan}
                    disabled={disabled}
                    error={error ? "Select a plan to continue." : undefined}
                  />
                </div>
              </div>
              <ControlsPanel>
                <SizeControl options={SIZES} value={size} onChange={setSize} />
                <SwitchControl
                  label="States"
                  items={[
                    { label: "Error", checked: error, onChange: setError },
                    { label: "Disabled", checked: disabled, onChange: setDisabled },
                  ]}
                />
              </ControlsPanel>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use radios for a single choice in a short list. Group related options and keep
                  one selected value per group. Do not invent Radio.
                </p>
              </div>
              <CodeBlock code={masterCode(size, error, disabled)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack} style={PREVIEW}>
                  {SIZES.map((step) => (
                    <RadioGroup
                      key={step}
                      name={`plan-${step}`}
                      legend={`Plan (${step})`}
                      size={step}
                      options={PLAN}
                      defaultValue="pro"
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use lg when the choice is a primary decision, md for most forms, and sm in dense
                  filters or side panels.
                </p>
              </div>
              <CodeBlock
                code={SIZES.map(
                  (step) =>
                    `<RadioGroup name="plan" legend="Plan (${step})" size="${step}" defaultValue="pro" options={plan} />`,
                ).join("\n")}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Card with avatars</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={CARD_PREVIEW}>
                  <RadioGroup name="assignee" legend="Assignee" layout="card" defaultValue="maya" options={ASSIGNEES} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  avatar leads each card with a kit Avatar named by the label. It is decorative: the
                  label names the option and the description is read after it.
                </p>
              </div>
              <CodeBlock
                code={
                  '<RadioGroup name="assignee" legend="Assignee" layout="card" defaultValue="maya" options={[\n  { value: "maya", label: "Maya Chen", description: "maya@northwind.dev", avatar: { src: "/faces/maya-chen.jpg" } },\n  { value: "iris", label: "Iris Okafor", description: "iris@northwind.dev", avatar: { initials: "IO" } },\n]} />'
                }
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Card with brand marks</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={CARD_PREVIEW}>
                  <RadioGroup name="payment" legend="Payment method" layout="card" defaultValue="business" options={PAYMENT} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  A payment or brand mark is a square Avatar with src. Keep the card type and last
                  digits in the label so the mark never carries meaning alone.
                </p>
              </div>
              <CodeBlock
                code={
                  '<RadioGroup name="payment" legend="Payment method" layout="card" defaultValue="business" options={[\n  { value: "business", label: "Business card ending 4242", description: "Expires 06/28", avatar: { src: cardMark, shape: "square" }, badge: "Default" },\n]} />'
                }
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Card with icons</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={CARD_PREVIEW}>
                  <RadioGroup name="notify" legend="Notify me about" layout="card" defaultValue="mentions" options={NOTIFY} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  icon takes a Lucide name or component. One leading mark per option: avatar wins
                  over icon. Need a price? Use TileGroup.
                </p>
              </div>
              <CodeBlock
                code={
                  '<RadioGroup name="notify" legend="Notify me about" layout="card" defaultValue="mentions" options={[\n  { value: "all", label: "Everything", description: "Every run, comment and mention.", icon: "Bell" },\n  { value: "mentions", label: "Mentions only", description: "When someone names you.", icon: "MessageCircle" },\n]} />'
                }
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Error</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW}>
                  <RadioGroup
                    name="plan-error"
                    legend="Plan"
                    size="lg"
                    options={PLAN}
                    error="Select a plan to continue."
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Show error on the group when a choice is required and still empty, or when the
                  selection is not allowed. Keep the message specific.
                </p>
              </div>
              <CodeBlock
                code={'<RadioGroup name="plan" legend="Plan" size="lg" error="Select a plan to continue." options={plan} />'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Disabled option</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW}>
                  <RadioGroup
                    name="region"
                    legend="Region"
                    size="lg"
                    defaultValue="us"
                    options={[
                      { value: "us", label: "United States" },
                      { value: "eu", label: "Europe", disabled: true },
                    ]}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Disable a single option when it is unavailable for the current account. Keep the
                  label readable so people know what they are missing.
                </p>
              </div>
              <CodeBlock
                code={
                  '<RadioGroup name="region" legend="Region" defaultValue="us" options={[{ value: "us", label: "United States" }, { value: "eu", label: "Europe", disabled: true }]} />'
                }
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Disabled group</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW}>
                  <RadioGroup
                    name="seat"
                    legend="Seat type"
                    size="lg"
                    defaultValue="editor"
                    disabled
                    options={[
                      { value: "viewer", label: "Viewer" },
                      { value: "editor", label: "Editor" },
                    ]}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Disable the whole group when the parent step or permission locks the choice.
                </p>
              </div>
              <CodeBlock
                code={'<RadioGroup name="seat" legend="Seat type" defaultValue="editor" disabled options={seats} />'}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
