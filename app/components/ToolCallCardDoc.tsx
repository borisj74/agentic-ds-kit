"use client";

import { useState, type ReactNode } from "react";
import { ToolCallCard } from "agentic-ds-kit";
import type { ToolCall } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";
import { useDemoPlay } from "./useDemoPlay";

const ARGS = { query: "invoice total", path: "src/billing", limit: 20 };
const RESULT = [
  "invoice.ts:41 return subtotal * (1 + rate);",
  "invoice.ts:88 const total = calcTotal(inv);",
  "summary.ts:12 total: formatMoney(t),",
];
const ERROR = ["FAIL invoice.test.ts › rounds to cents", "Expected 107.1 · Received 107.10000000000001"];
const CALLS: ToolCall[] = [
  { id: "1", name: "read_file", summary: "invoice.ts", status: "done", duration: "0.4s" },
  { id: "2", name: "search_files", summary: "3 matches", status: "done", duration: "0.9s" },
  { id: "3", name: "edit_file", summary: "+2 −1", status: "done", duration: "0.2s" },
  { id: "4", name: "run_tests", summary: "invoice.test.ts", status: "running", duration: "1.1s" },
];

// Master preview plays live: the search finishes and draws its check; in the grouped card the calls
// finish one by one and run_tests fails with a cross.
const PLAY_CALLS: ToolCall[][] = [
  [{ ...CALLS[0], status: "running", duration: undefined }],
  [CALLS[0], { ...CALLS[1], status: "running", duration: undefined }],
  [CALLS[0], CALLS[1], { ...CALLS[2], status: "running", duration: undefined }],
  [CALLS[0], CALLS[1], CALLS[2], { ...CALLS[3], status: "running" }],
  [CALLS[0], CALLS[1], CALLS[2], { ...CALLS[3], status: "error", summary: "3 failed · exit code 1", duration: "8.1s" }],
];
const PLAY_FRAMES = PLAY_CALLS.map((calls, index) => ({ calls, searchDone: index >= 1 }));

const noop = () => {};

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Running — live timer",
    about: "A running call spins its marker and shows a Running Badge. With startedAt the timer ticks every 100ms.",
    code: `<ToolCallCard name="search_files" summary='query: "invoice total"' status="running" startedAt={startedAt} args={args} />`,
    render: <ToolCallCard name="search_files" summary='query: "invoice total"' status="running" duration="1.2s" args={ARGS} />,
  },
  {
    title: "Done — collapsed",
    about: "The default: one line with a check, the name in mono, a summary and the time. The chevron opens the detail.",
    code: `<ToolCallCard name="read_file" summary="src/billing/invoice.ts · 142 lines" duration="0.4s" result={lines} />`,
    render: <ToolCallCard name="read_file" summary="src/billing/invoice.ts · 142 lines" duration="0.4s" result={RESULT} />,
  },
  {
    title: "Expanded — arguments and result",
    about: "Open, a call shows its arguments as JSON and its result lines. resultMeta labels the result.",
    code: `<ToolCallCard name="search_files" summary="3 matches in 2 files" duration="0.9s" args={args} result={lines} resultMeta="3 of 3" defaultExpanded />`,
    render: (
      <ToolCallCard
        name="search_files"
        summary="3 matches in 2 files"
        duration="0.9s"
        args={ARGS}
        result={RESULT}
        resultMeta="3 of 3"
        defaultExpanded
      />
    ),
  },
  {
    title: "Failed — retry",
    about: "A failed call says Failed with the CircleX icon and opens by default with the failure in mono and Retry. attempt says how many tries are left.",
    code: `<ToolCallCard name="run_tests" summary="3 failed · exit code 1" status="error" duration="8.1s" error={lines} onRetry={retry} attempt={{ n: 1, max: 3 }} />`,
    render: (
      <ToolCallCard
        name="run_tests"
        summary="3 failed · exit code 1"
        status="error"
        duration="8.1s"
        error={ERROR}
        onRetry={noop}
        attempt={{ n: 1, max: 3 }}
      />
    ),
  },
  {
    title: "Group — summary",
    about: "calls rolls several calls into one row: \"Ran 4 tools · 3 done · 1 running\". Open it to see each call.",
    code: `<ToolCallCard calls={calls} duration="2.6s" defaultExpanded />`,
    render: <ToolCallCard calls={CALLS} duration="2.6s" defaultExpanded />,
  },
];

export function ToolCallCardDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const play = useDemoPlay(PLAY_FRAMES, 1200);
  const code = `<ToolCallCard
  name="search_files"
  summary="3 matches in 2 files"
  status="done"
  duration="0.9s"
  args={args}
  result={lines}
  resultMeta="3 of 3"
  defaultExpanded
/>`;

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>ToolCallCard</h2>
        <p className={styles.lede}>One tool call on one line. Not CodeSnippet. Not AgentTrail.</p>
      </header>

      <section className={styles.master} aria-labelledby="toolcallcard-master">
        <div className={styles.masterHeader}>
          <h2 id="toolcallcard-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>A finished call, opened to show its arguments and result. Variants shows running, failed and grouped calls.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={`${styles.canvasStack} ${styles.frameMd}`} key={play.run}>
                  <ToolCallCard
                    name="search_files"
                    summary={play.frame.searchDone ? "3 matches in 2 files" : 'query: "invoice total"'}
                    status={play.frame.searchDone ? "done" : "running"}
                    duration={play.frame.searchDone ? "0.9s" : undefined}
                    args={ARGS}
                    result={play.frame.searchDone ? RESULT : undefined}
                    resultMeta={play.frame.searchDone ? "3 of 3" : undefined}
                    defaultExpanded
                  />
                  <ToolCallCard calls={play.frame.calls} duration="2.6s" defaultExpanded />
                  <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: play.replay }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  ToolCallCard logs one call an agent made. Show the real arguments. A call that needs an OK first is an
                  ApprovalCard; a whole task is an AgentTrail.
                </p>
              </div>
              <CodeBlock code={code} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            {VARIANT_DOCS.map((doc) => (
              <section key={doc.title} className={styles.example}>
                <h2 className={styles.exampleTitle}>{doc.title}</h2>
                <div className={styles.exampleCanvas}>
                  <div className={agentDoc.stack}>{doc.render}</div>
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
