"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AgentCheckpoints } from "agentic-ds-kit";
import type { AgentCheckpoint, AgentCheckpointAttempt } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

/** One scripted step: how long it runs (ms), its tool call, and the error it fails with, if any. */
interface Plan {
  label: string;
  sublabel?: string;
  ms: number;
  error?: string;
}

const FIRST_RUN: Plan[] = [
  { label: "Read last week digest", sublabel: "read_file digest-prev.md", ms: 1100 },
  { label: "Pull invoice totals", sublabel: "query invoices --week 48", ms: 1500 },
  { label: "Draft the summary", sublabel: "write_file digest.md", ms: 1800, error: "Could not parse two invoice rows" },
  { label: "Send to finance", sublabel: "send_email finance@northwind.example", ms: 900 },
];

/** What a new attempt does differently from the step it replaces. */
const RETRY_LABEL: Record<string, string> = {
  "Draft the summary": "Rewrite the opening",
};

interface Demo {
  attempts: AgentCheckpointAttempt[];
  plans: Record<string, Plan>;
  startedAt: number;
}

/** "0:18" style time from a demo duration (sped up so the run reads like minutes of work). */
function clock(ms: number) {
  const seconds = Math.max(1, Math.round(ms / 100));
  return `0:${String(seconds).padStart(2, "0")}`;
}

function attemptOf(id: number, plans: Plan[], branchFrom?: string) {
  const attemptId = `a${id}`;
  const steps: AgentCheckpoint[] = plans.map((plan, index) => ({ id: `${attemptId}-${index}`, label: plan.label, status: "pending" }));
  const map = Object.fromEntries(plans.map((plan, index) => [`${attemptId}-${index}`, plan]));
  return { attempt: { id: attemptId, branchFrom, steps } satisfies AgentCheckpointAttempt, map };
}

function startDemo(now: number): Demo {
  const { attempt, map } = attemptOf(1, FIRST_RUN);
  return { attempts: [attempt], plans: map, startedAt: now };
}

/** Steps on the rail of an attempt: its branch point's line, then its own steps. */
function lineOf(attempts: AgentCheckpointAttempt[], index: number): AgentCheckpoint[] {
  const attempt = attempts[index];
  if (!attempt.branchFrom) return attempt.steps;
  const parent = attempts.findIndex((a, i) => i < index && a.steps.some((s) => s.id === attempt.branchFrom));
  const before = lineOf(attempts, parent);
  return [...before.slice(0, before.findIndex((s) => s.id === attempt.branchFrom) + 1), ...attempt.steps];
}

/** Runs the newest attempt one step at a time; a failed step stops the run until someone rewinds. */
function advance(demo: Demo, now: number): Demo {
  const last = demo.attempts.length - 1;
  const attempt = demo.attempts[last];
  if (!attempt || attempt.steps.some((s) => s.status === "failed")) return demo;
  const index = attempt.steps.findIndex((s) => s.status === "running" || s.status === "pending");
  if (index === -1) return demo;
  const step = attempt.steps[index];
  const plan = demo.plans[step.id];
  const steps = [...attempt.steps];
  let startedAt = demo.startedAt;
  if (step.status === "pending") {
    steps[index] = { ...step, status: "running", sublabel: plan.sublabel, timer: clock(0) };
    startedAt = now;
  } else {
    const elapsed = now - demo.startedAt;
    if (elapsed < plan.ms) {
      const timer = clock(elapsed);
      if (timer === step.timer) return demo;
      steps[index] = { ...step, timer };
    } else if (plan.error) {
      steps[index] = { ...step, status: "failed", timer: undefined, duration: undefined, sublabel: plan.error };
    } else {
      steps[index] = { ...step, status: "done", timer: undefined, duration: clock(plan.ms), sublabel: undefined };
    }
  }
  const attempts = [...demo.attempts];
  attempts[last] = { ...attempt, steps };
  return { ...demo, attempts, startedAt };
}

/** Rewind: the steps cut short turn stopped, and a new attempt runs the rest again from the checkpoint. */
function rewind(demo: Demo, stepId: string, now: number): Demo {
  const front = lineOf(demo.attempts, demo.attempts.length - 1);
  const cut = front.findIndex((s) => s.id === stepId);
  const rest = cut === -1 ? [] : front.slice(cut + 1);
  const attempts = demo.attempts.map((a) => ({
    ...a,
    steps: a.steps.map((s) =>
      s.status === "running" ? { ...s, status: "stopped" as const, duration: s.timer, timer: undefined, sublabel: undefined } : s.status === "pending" ? { ...s, status: "stopped" as const } : s,
    ),
  }));
  const plans = rest.map((s) => {
    const plan = demo.plans[s.id];
    return { ...plan, label: RETRY_LABEL[plan.label] ?? plan.label, error: undefined };
  });
  const { attempt, map } = attemptOf(demo.attempts.length + 1, plans, stepId);
  return { attempts: [...attempts, attempt], plans: { ...demo.plans, ...map }, startedAt: now };
}

const ATTEMPT_1: AgentCheckpointAttempt = {
  id: "a1",
  steps: [
    { id: "read", label: "Read last week digest", status: "done", duration: "0:11" },
    { id: "pull", label: "Pull invoice totals", status: "done", duration: "0:24" },
    { id: "draft", label: "Draft the summary", status: "running", timer: "0:18", sublabel: "write_file digest.md" },
    { id: "send", label: "Send to finance", status: "pending" },
  ],
};

const REPLACED: AgentCheckpointAttempt = {
  ...ATTEMPT_1,
  steps: ATTEMPT_1.steps.map((s) => (s.id === "draft" ? { ...s, status: "stopped", duration: "0:18", timer: undefined, sublabel: undefined } : s.id === "send" ? { ...s, status: "stopped" } : s)),
};

const AFTER_REWIND: AgentCheckpointAttempt[] = [
  REPLACED,
  {
    id: "a2",
    branchFrom: "pull",
    steps: [
      { id: "rewrite", label: "Rewrite the opening", status: "running", timer: "0:09", sublabel: "write_file digest.md" },
      { id: "send2", label: "Send to finance", status: "pending" },
    ],
  },
];

const FAILED: AgentCheckpointAttempt[] = [
  REPLACED,
  {
    id: "a2",
    branchFrom: "pull",
    steps: [
      { id: "rewrite", label: "Rewrite the opening", status: "failed", sublabel: "Could not parse two invoice rows" },
      { id: "send2", label: "Send to finance", status: "pending" },
    ],
  },
];

const noop = () => {};

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode; narrow?: boolean }[] = [
  {
    title: "Live run",
    about: "One attempt: the counter reads 3/4. Hover or focus a done step and Rewind here takes the place of its time; on touch screens it stays visible.",
    code: `<AgentCheckpoints title="Weekly invoice digest" tag="example" attempts={[attempt]} onRewind={rewind} />`,
    render: <AgentCheckpoints title="Weekly invoice digest" icon="GitCommitVertical" tag="example" attempts={[ATTEMPT_1]} onRewind={noop} />,
  },
  {
    title: "After a rewind",
    about: "Attempt 2 started from Pull invoice totals. Attempt 1 hangs under it, faded, on the same rail. The pager switches attempts; older attempts than the replaced one live only in the pager.",
    code: `<AgentCheckpoints title="Weekly invoice digest" attempts={[attempt1, { id: "a2", branchFrom: "pull", steps }]} onRewind={rewind} />`,
    render: <AgentCheckpoints title="Weekly invoice digest" icon="GitCommitVertical" tag="example" attempts={AFTER_REWIND} onRewind={noop} />,
  },
  {
    title: "Failed step",
    about: "Danger goes on the mark and the text only. A failed step is a checkpoint too, so it can be rewound to.",
    code: `{ id: "rewrite", label: "Rewrite the opening", status: "failed", sublabel: "Could not parse two invoice rows" }`,
    render: <AgentCheckpoints title="Weekly invoice digest" icon="GitCommitVertical" tag="example" attempts={FAILED} onRewind={noop} />,
  },
  {
    title: "Empty and one step",
    about: "No steps yet shows a short empty line. One step shows a single row and a 1/1 counter. Without onRewind there is no Rewind.",
    code: `<AgentCheckpoints title="Weekly invoice digest" attempts={[]} />`,
    render: (
      <div className={agentDoc.stack}>
        <div className={styles.frameFull}>
          <AgentCheckpoints title="Weekly invoice digest" icon="GitCommitVertical" tag="example" attempts={[]} />
        </div>
        <div className={styles.frameFull}>
          <AgentCheckpoints
            title="Weekly invoice digest"
            icon="GitCommitVertical"
            tag="example"
            attempts={[{ id: "a1", steps: [{ id: "read", label: "Read last week digest", status: "running", timer: "0:04", sublabel: "read_file digest-prev.md" }] }]}
          />
        </div>
      </div>
    ),
  },
  {
    title: "Phone width",
    about: "On a narrow card the pager wraps under the title, and a row's time and Rewind here drop under a long label. The replaced attempt stays on the single rail.",
    code: `<AgentCheckpoints title="Weekly invoice digest" attempts={attempts} onRewind={rewind} />`,
    render: <AgentCheckpoints title="Weekly invoice digest" icon="GitCommitVertical" tag="example" attempts={AFTER_REWIND} onRewind={noop} />,
    narrow: true,
  },
];

export function AgentCheckpointsDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [demo, setDemo] = useState<Demo>(() => ({ attempts: [], plans: {}, startedAt: 0 }));
  const [run, setRun] = useState(0);

  // Start after mount (times come from the client clock), then step the run on a short beat.
  useEffect(() => {
    const first = window.setTimeout(() => setDemo(startDemo(Date.now())), 300);
    const id = window.setInterval(() => setDemo((d) => advance(d, Date.now())), 100);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [run]);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>AgentCheckpoints</h2>
        <p className={styles.lede}>A run timeline where every finished step is a checkpoint you can rewind to. Not AgentTrail.</p>
      </header>

      <section className={styles.master} aria-labelledby="agentcheckpoints-master">
        <div className={styles.masterHeader}>
          <h2 id="agentcheckpoints-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            The run reads, pulls totals, then fails to draft the summary. Hover Pull invoice totals, choose Rewind here and
            confirm: a second attempt starts from there and the first stays faded under it. Use the pager to switch attempts.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={`${styles.canvasStack} ${styles.frameMd}`}>
                  <div className={styles.frameMd}>
                    <AgentCheckpoints
                      key={run}
                      title="Weekly invoice digest"
                      icon="GitCommitVertical"
                      tag="example"
                      attempts={demo.attempts}
                      onRewind={(stepId) => setDemo((d) => rewind(d, stepId, Date.now()))}
                    />
                  </div>
                  <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: () => setRun((n) => n + 1) }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Keep every attempt in start order. Each attempt lists only its own steps; branchFrom names the step it
                  started from. In onRewind, mark the steps that were cut short stopped and add the new attempt. A new
                  attempt comes to the front by itself; the pager reaches the older ones.
                </p>
              </div>
              <CodeBlock
                code={`<AgentCheckpoints
  title="Weekly invoice digest"
  attempts={[
    { id: "a1", steps: [read, pull, draft, send] },
    { id: "a2", branchFrom: "pull", steps: [rewrite, send2] },
  ]}
  onRewind={(stepId) => startAttemptFrom(stepId)}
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
                  <div className={doc.narrow ? styles.frameSm : styles.frameMd}>{doc.render}</div>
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
