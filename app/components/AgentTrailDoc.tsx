"use client";

import { useState, type ReactNode } from "react";
import { AgentTrail } from "agentic-ds-kit";
import type { AgentTrailStep } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";
import { useDemoPlay } from "./useDemoPlay";

const APPROVAL_STEPS: AgentTrailStep[] = [
  { id: "read", label: "Read auth module", status: "done", duration: "4.1s" },
  { id: "draft", label: "Draft patch", status: "done", duration: "12.0s" },
  {
    id: "approve",
    label: "Awaiting approval",
    status: "approval",
    timer: "18s",
    sublabel: "write_file src/middleware/auth.ts",
  },
  { id: "test", label: "Run unit tests", status: "pending" },
  { id: "pr", label: "Open pull request", status: "pending" },
];

const RUNNING_STEPS: AgentTrailStep[] = [
  { id: "read", label: "Read auth module", status: "done", duration: "4.1s" },
  { id: "apply", label: "Apply rate-limit patch", status: "running", timer: "18s", sublabel: "applying hunk 2/4" },
  { id: "test", label: "Run unit tests", status: "pending" },
];

const FAILED_STEPS: AgentTrailStep[] = [
  { id: "read", label: "Read auth module", status: "done", duration: "4.1s" },
  { id: "apply", label: "Apply rate-limit patch", status: "done", duration: "9.6s" },
  { id: "test", label: "Run unit tests", status: "failed", duration: "31.2s", sublabel: "3 tests failed · exit code 1" },
  { id: "pr", label: "Open pull request", status: "pending" },
];

const DONE_STEPS: AgentTrailStep[] = APPROVAL_STEPS.map((step, index) => ({
  ...step,
  label: index === 2 ? "Write middleware" : step.label,
  status: "done",
  duration: ["4.1s", "12.0s", "2.3s", "28.4s", "3.0s"][index],
  sublabel: undefined,
  timer: undefined,
}));

// Master preview plays a run live: rows arrive one by one, steps go running → done, one fails and
// its retry passes. Each new row rises in and each finished marker draws its check or cross.
const READ_DONE: AgentTrailStep = { id: "read", label: "Read auth module", status: "done", duration: "4.1s" };
const APPLY_DONE: AgentTrailStep = { id: "apply", label: "Apply rate-limit patch", status: "done", duration: "9.6s" };
const TEST_FAILED: AgentTrailStep = { id: "test", label: "Run unit tests", status: "failed", duration: "31.2s", sublabel: "3 tests failed · exit code 1" };
const RETEST_DONE: AgentTrailStep = { id: "retest", label: "Fix and re-run tests", status: "done", duration: "12.4s" };
const PLAY_FRAMES: AgentTrailStep[][] = [
  [{ ...READ_DONE, status: "running", duration: undefined, timer: "2s" }],
  [READ_DONE, { ...APPLY_DONE, status: "running", duration: undefined, timer: "3s", sublabel: "applying hunk 2/4" }],
  [READ_DONE, APPLY_DONE, { ...TEST_FAILED, status: "running", duration: undefined, timer: "5s", sublabel: "npm test" }],
  [READ_DONE, APPLY_DONE, TEST_FAILED],
  [READ_DONE, APPLY_DONE, TEST_FAILED, { ...RETEST_DONE, status: "running", duration: undefined, timer: "4s", sublabel: "npm test" }],
  [
    READ_DONE,
    APPLY_DONE,
    TEST_FAILED,
    RETEST_DONE,
    { id: "approve", label: "Awaiting approval", status: "approval", timer: "18s", sublabel: "write_file src/middleware/auth.ts" },
  ],
  [
    READ_DONE,
    APPLY_DONE,
    TEST_FAILED,
    RETEST_DONE,
    { id: "approve", label: "Awaiting approval", status: "approval", timer: "18s", sublabel: "write_file src/middleware/auth.ts" },
    { id: "pr", label: "Open pull request", status: "pending" },
  ],
];

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Current step awaiting approval",
    about:
      "status approval marks the step that waits for the person; pair it with an ApprovalCard. timer is the live wait, sublabel the tool call in mono. The counter reads 3/5.",
    code: `<AgentTrail
  title="Implement login rate limit"
  icon="GitPullRequest"
  tag="feat/rate-limit"
  steps={[
    { id: "read", label: "Read auth module", status: "done", duration: "4.1s" },
    { id: "draft", label: "Draft patch", status: "done", duration: "12.0s" },
    { id: "approve", label: "Awaiting approval", status: "approval", timer: "18s", sublabel: "write_file src/middleware/auth.ts" },
    { id: "test", label: "Run unit tests", status: "pending" },
    { id: "pr", label: "Open pull request", status: "pending" },
  ]}
/>`,
    render: (
      <AgentTrail
        className={styles.frameMd}
        title="Implement login rate limit"
        icon="GitPullRequest"
        tag="feat/rate-limit"
        steps={APPROVAL_STEPS}
      />
    ),
  },
  {
    title: "Without header",
    about:
      "header={false} drops the title and the counter, for a trail that sits under a heading of its own (CitedAnswer's web search trail). The section is then named by aria-label={title}.",
    code: `<AgentTrail variant="list" header={false} title="Searched 2 queries" steps={steps} />`,
    render: <AgentTrail className={styles.frameMd} variant="list" header={false} title="Searched 2 queries" steps={RUNNING_STEPS} />,
  },
  {
    title: "Current step running",
    about: "status running spins the marker (off under reduced motion). A sub-step line shows what it is doing now.",
    code: `<AgentTrail
  title="Current · running"
  steps={[
    { id: "read", label: "Read auth module", status: "done", duration: "4.1s" },
    { id: "apply", label: "Apply rate-limit patch", status: "running", timer: "18s", sublabel: "applying hunk 2/4" },
    { id: "test", label: "Run unit tests", status: "pending" },
  ]}
/>`,
    render: <AgentTrail className={styles.frameMd} title="Current · running" steps={RUNNING_STEPS} />,
  },
  {
    title: "Failed step",
    about: "status failed stops the trail at that step; sublabel says why.",
    code: `<AgentTrail
  title="Implement login rate limit"
  steps={[
    …,
    { id: "test", label: "Run unit tests", status: "failed", duration: "31.2s", sublabel: "3 tests failed · exit code 1" },
    { id: "pr", label: "Open pull request", status: "pending" },
  ]}
/>`,
    render: <AgentTrail className={styles.frameMd} title="Implement login rate limit" steps={FAILED_STEPS} />,
  },
  {
    title: "Complete",
    about: "Every step done: the counter reads 5/5 and the rail is strong end to end.",
    code: `<AgentTrail title="Implement login rate limit" icon="GitPullRequest" steps={doneSteps} />`,
    render: (
      <AgentTrail className={styles.frameMd} title="Implement login rate limit" icon="GitPullRequest" steps={DONE_STEPS} />
    ),
  },
];

export function AgentTrailDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const play = useDemoPlay(PLAY_FRAMES, 1200);
  const code = [
    "<AgentTrail",
    '  title="Implement login rate limit"',
    '  icon="GitPullRequest"',
    '  tag="feat/rate-limit"',
    "  steps={steps}",
    "/>",
  ].join("\n");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>AgentTrail</h2>
        <p className={styles.lede}>What an agent did and is doing now. Not Timeline. Not ProgressSteps.</p>
      </header>

      <section className={styles.master} aria-labelledby="agenttrail-master">
        <div className={styles.masterHeader}>
          <h2 id="agenttrail-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Done steps show their duration, the current step a live timer, pending steps wait below.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={`${styles.canvasStack} ${styles.frameMd}`}>
                  <AgentTrail
                    key={play.run}
                    className={styles.frameMd}
                    title="Implement login rate limit"
                    icon="GitPullRequest"
                    tag="feat/rate-limit"
                    steps={play.frame}
                  />
                  <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: play.replay }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  AgentTrail logs one agent run. AgentPlan shows what it intends to do; AgentFleet shows many agents.
                  Approvals go in an ApprovalCard next to the trail, not inside it.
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
                  <div className={styles.frameMd}>{doc.render}</div>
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
