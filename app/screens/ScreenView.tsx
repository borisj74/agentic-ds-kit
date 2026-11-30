"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Breadcrumb, Table } from "agentic-ds-kit";
import { BlockPreview } from "../_components/BlockPreview";
import { SCREEN_STORIES } from "../_components/screens";
import { StoryPlayback, type StoryRun } from "../_components/StoryPlayback";
import { usePreviewState } from "../_components/usePreviewState";
import { CodeBlock } from "../components/CodeBlock";
import { screenPrompt } from "@/lib/pattern-prompt";
import { screenDoc, type ScreenState } from "@/lib/screens";
import { componentLabel } from "@/lib/playground-nav";
import styles from "../patterns/patterns.module.css";
import playground from "../playground.module.css";

const STATE_ITEMS: { value: ScreenState; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "detail-open", label: "Detail open" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "live", label: "Live" },
  { value: "blocked", label: "Blocked" },
  { value: "edited", label: "Edited" },
  { value: "high-risk", label: "High risk" },
  { value: "changes-requested", label: "Changes requested" },
  { value: "drawer-open", label: "Drawer open" },
  { value: "needs-attention", label: "Needs attention" },
  { value: "agents-only", label: "Agents only" },
  { value: "test-run", label: "Test run" },
  { value: "thinking", label: "Thinking" },
  { value: "awaiting-approval", label: "Awaiting approval" },
  { value: "approved", label: "Approved" },
  { value: "error", label: "Error" },
  { value: "incident", label: "Incident" },
  { value: "approvals-cleared", label: "Approvals cleared" },
  { value: "mitigated", label: "Mitigated" },
  { value: "resolved", label: "Resolved" },
  { value: "filtered-empty", label: "Filtered empty" },
  { value: "create-agent", label: "Create agent" },
  { value: "new-agent-setup", label: "New agent setup" },
  { value: "past-due", label: "Past due" },
  { value: "invoices-tab", label: "Invoices tab" },
  { value: "activity-tab", label: "Activity tab" },
];

function List({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id} className={styles.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A screen's page: the live screen with its page states, the contract fields, and the snippet. */
export function ScreenView({ slug }: { slug: string }) {
  const doc = screenDoc(slug);
  // Only the page states this screen's contract lists (states.page).
  const stateItems = STATE_ITEMS.filter((item) => doc?.contract.states.page?.includes(item.value)).map((item) => ({
    id: item.value,
    label: doc?.stateLabels?.[item.value] ?? item.label,
  }));
  // ?state=<id> keeps the link shareable; back and forward step through the states picked.
  const [state, pickState] = usePreviewState(stateItems.map((item) => item.id));
  // Play runs the screen's story in the frame; picking a state goes back to that still.
  const [run, setRun] = useState<StoryRun | null>(null);
  const hasStory = SCREEN_STORIES.has(slug);
  if (!doc) return null;
  const { label: title, name, contract, lead, usage } = doc;
  const live = run ? `&simulate=live&run=${run.id}` : "";
  const frameUrl = (id: string, mode: string) => `/frame/screens/${id}?mode=${mode}&state=${state}${live}`;
  const propRows = Object.entries(contract.props).map(([prop, spec]) => ({
    prop: <code>{prop}</code>,
    type: spec.type,
    default: spec.default === undefined ? (spec.required ? "required" : "—") : String(spec.default),
    note: [spec.shape, spec.note].filter(Boolean).join(" "),
  }));

  return (
    <div className={playground.page}>
      <article className={styles.article}>
        <Breadcrumb items={[{ label: "Screens", href: "/screens" }, { label: title }]} />
        <div className={`${styles.chips} ${playground.screenTag}`}>
          <Badge size="sm" tone="neutral">
            {contract.category}
          </Badge>
          <Badge size="sm" tone="neutral" appearance="soft">
            Screen
          </Badge>
        </div>
        <h1 className={playground.pageTitle}>{title}</h1>
        <p className={playground.pageLead}>{lead}</p>

        <div className={styles.previewAnchor}>
          <BlockPreview
            slug={slug}
            title={title}
            importLine={contract.import}
            usage={usage}
            contract={JSON.stringify(contract, null, 2)}
            prompt={screenPrompt(name, contract, "default")}
            cursorPrompt={screenPrompt(name, contract, "cursor")}
            frameUrl={frameUrl}
            frameLabel="screen"
            states={stateItems}
            state={state}
            onStateChange={(id) => {
              setRun(null);
              pickState(id);
            }}
            playback={hasStory ? <StoryPlayback run={run} onRunChange={setRun} /> : undefined}
          />
        </div>

        <Section id={`${slug}-what`} title="What a screen is">
          <p className={playground.body}>
            A screen is a whole page exported from the kit, built only from kit components and tokens. Import it once,
            pass your data and callbacks, and render it as the page: it brings its own nav and{" "}
            <code>&lt;main&gt;</code>, and its loading and empty states are built in. A pattern is the copy-in version you
            own and change; a block is one area that sits inside your <code>&lt;main&gt;</code>.
          </p>
        </Section>

        <Section id={`${slug}-when`} title="When to use">
          <List items={contract.useWhen} />
        </Section>

        <Section id={`${slug}-not`} title="When not to use">
          <List items={contract.doNotUseWhen} />
        </Section>

        <Section id={`${slug}-usage`} title="Usage">
          <CodeBlock code={contract.snippet} />
          <CodeBlock code={usage} />
        </Section>

        <Section id={`${slug}-props`} title="Props">
          <Table
            caption={`${name} props, from the screen contract.`}
            columns={[
              { key: "prop", header: "Prop", emphasis: true },
              { key: "type", header: "Type" },
              { key: "default", header: "Default" },
              { key: "note", header: "Notes" },
            ]}
            rows={propRows}
          />
        </Section>

        <Section id={`${slug}-states`} title="States">
          <ul className={styles.list}>
            {Object.entries(contract.states).map(([group, values]) => (
              <li key={group}>
                <strong>{group}</strong>: {values.join(", ")}
              </li>
            ))}
          </ul>
        </Section>

        <Section id={`${slug}-a11y`} title="Accessibility">
          <List items={contract.a11y.requirements} />
        </Section>

        <Section id={`${slug}-responsive`} title="Responsive">
          <List items={contract.responsive} />
        </Section>

        <Section id={`${slug}-donot`} title="Do not">
          <List items={contract.doNot} />
        </Section>

        <Section id={`${slug}-built`} title="Built from">
          <ul className={styles.chips}>
            {contract.composes.map((id) => (
              <li key={id}>
                <Link href={`/components/${id}`} className={styles.chip}>
                  {componentLabel(id)}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </article>
    </div>
  );
}
