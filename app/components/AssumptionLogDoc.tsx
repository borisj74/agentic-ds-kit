"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AssumptionLog } from "agentic-ds-kit";
import type { Assumption } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

/** A fake pricing-update run: what the agent decided without asking. */
const OPEN: Assumption[] = [
  {
    id: "currency",
    text: "Supplier prices are in EUR",
    confidence: 0.42,
    source: "default",
    steps: [{ label: "Read supplier sheet", done: true }, { label: "Convert prices", done: true }, "Write EU list"],
    status: "open",
  },
  {
    id: "vat",
    text: "Supplier prices exclude VAT",
    confidence: 0.64,
    source: "earlier chat",
    steps: [{ label: "Convert prices", done: true }, "Write EU list"],
    status: "open",
  },
  {
    id: "rounding",
    text: "Round shop prices to .99",
    confidence: 0.81,
    source: "price-rules.md",
    steps: ["Write EU list"],
    status: "open",
  },
  {
    id: "season",
    text: "The spring catalogue starts on 1 March",
    confidence: 0.9,
    source: "catalogue.yaml",
    steps: ["Schedule the price change"],
    status: "open",
  },
];

const MIXED: Assumption[] = [
  OPEN[0],
  { ...OPEN[1], status: "corrected", correction: "Supplier prices include 21% VAT" },
  { ...OPEN[2], status: "confirmed" },
  OPEN[3],
];

const EXTRA: Assumption[] = [
  { id: "region", text: "Ship to EU addresses only", confidence: 0.86, source: "earlier chat", steps: ["Write EU list"], status: "open" },
];

const noop = () => {};

/** Clicks the first button whose text is `label` (or starts with it, for a queue row), inside `root`. */
function clickButton(root: ParentNode | null | undefined, label: string, prefix = false) {
  const button = Array.from(root?.querySelectorAll("button") ?? []).find((b) => {
    const text = b.textContent?.trim() ?? "";
    return prefix ? text.startsWith(label) : text === label;
  });
  button?.click();
}

/** Types into a React-controlled input the way a person would, so its onChange runs. */
function typeInto(input: HTMLInputElement | null | undefined, text: string) {
  if (!input) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

const ITEMS_CODE = `items={[
    { id: "currency", text: "Supplier prices are in EUR", confidence: 0.42, source: "default", steps: [{ label: "Read supplier sheet", done: true }, { label: "Convert prices", done: true }, "Write EU list"], status: "open" },
    { id: "vat", text: "Supplier prices exclude VAT", confidence: 0.64, source: "earlier chat", steps: [...], status: "corrected", correction: "Supplier prices include 21% VAT" },
  ]}`;

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Open — weakest first",
    about: "The weakest open guess is in focus: a small Meter and the word Low, Medium or High, its source as a Tag, and the steps that use it listed in place (a check for done steps, a number for the rest). The other open guesses queue under \"Then check\"; click one to bring it into focus.",
    code: `<AssumptionLog ${ITEMS_CODE} onConfirm={confirm} onCorrect={correct} />`,
    render: <AssumptionLog items={OPEN} onConfirm={noop} onCorrect={noop} />,
  },
  {
    title: "Mixed — confirmed and corrected",
    about: "All shows the open focus and queue, then the quiet rows: corrected ones show the old text struck through, the new text, and how many steps the agent will redo; confirmed ones go muted.",
    code: `<AssumptionLog items={items} filter="all" onConfirm={confirm} onCorrect={correct} />`,
    render: <AssumptionLog items={MIXED} filter="all" onConfirm={noop} onCorrect={noop} />,
  },
  {
    title: "Long list — limit",
    about: "The queue shows only the next few; \"Show n more\" reveals the rest and moves focus to the first new row. limit={0} shows every row.",
    code: `<AssumptionLog items={items} limit={2} onConfirm={confirm} onCorrect={correct} />`,
    render: <AssumptionLog items={[...OPEN, ...EXTRA]} limit={2} onConfirm={noop} onCorrect={noop} />,
  },
  {
    title: "Compact — for a run header",
    about: "compact is one line: the open count and the weakest open assumption with its confidence.",
    code: `<AssumptionLog compact items={items} />`,
    render: <AssumptionLog compact items={OPEN} />,
  },
  {
    title: "Empty — nothing left to check",
    about: "When no rows match the filter, the list is a kit Empty.",
    code: `<AssumptionLog items={[]} />`,
    render: <AssumptionLog items={[]} />,
  },
];

export function AssumptionLogDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [items, setItems] = useState<Assumption[]>(OPEN);
  const [run, setRun] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  useEffect(() => clearTimers, []);

  // Replay only: the first load stays still. Open a queued guess, confirm it, then correct the weakest.
  function replay() {
    clearTimers();
    setItems(OPEN);
    setRun((n) => n + 1);
    const frame = () => frameRef.current;
    const steps: [number, () => void][] = [
      [800, () => clickButton(frame(), "Supplier prices exclude VAT", true)],
      [1600, () => clickButton(frame(), "Confirm")],
      [1600, () => clickButton(frame(), "Correct")],
      [900, () => typeInto(frame()?.querySelector("input"), "Supplier prices are in USD")],
      [1400, () => clickButton(frame(), "Save")],
    ];
    let at = 0;
    for (const [wait, step] of steps) {
      at += wait;
      timers.current.push(window.setTimeout(step, at));
    }
  }

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>AssumptionLog</h2>
        <p className={styles.lede}>The guesses an agent made without asking. Not DecisionCard. Not MemoryPanel.</p>
      </header>

      <section className={styles.master} aria-labelledby="assumptionlog-master">
        <div className={styles.masterHeader}>
          <h2 id="assumptionlog-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>The weakest guess first. Click a queued one to bring it into focus; Correct: Enter saves, Escape cancels.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <div ref={frameRef} className={agentDoc.frameDrawerLg}>
                    <AssumptionLog
                      key={run}
                      items={items}
                      onConfirm={(id) => setItems((list) => list.map((a) => (a.id === id ? { ...a, status: "confirmed" } : a)))}
                      onCorrect={(id, correction) =>
                        setItems((list) => list.map((a) => (a.id === id ? { ...a, status: "corrected", correction } : a)))
                      }
                    />
                  </div>
                  <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: replay }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  AssumptionLog shows what the agent decided on its own, weakest first: the guess in focus lists the steps
                  that lean on it, and the rest queue under it. Confirm or correct it before it matters. A question the
                  agent waits on is a DecisionCard.
                </p>
              </div>
              <CodeBlock
                code={`<AssumptionLog
  ${ITEMS_CODE}
  onConfirm={confirm}
  onCorrect={(id, correction) => correct(id, correction)}
/>`}
              />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            {VARIANT_DOCS.map((doc) => (
              <section key={doc.title} className={styles.example}>
                <h2 className={styles.exampleTitle}>{doc.title}</h2>
                <div className={styles.exampleCanvas}>
                  <div className={agentDoc.frameDrawerLg}>{doc.render}</div>
                </div>
                <div>
                  <h3 className={styles.usageTitle}>Usage</h3>
                  <p className={styles.usageBody}>{doc.about}</p>
                </div>
                <CodeBlock code={doc.code} />
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
