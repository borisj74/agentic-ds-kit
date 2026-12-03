"use client";

import { useEffect, useState, type ReactNode } from "react";
import { TerminalStream } from "agentic-ds-kit";
import type { TerminalCommand } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

/** One scripted command: the lines it prints, how far apart (ms), and how it ends if nobody stops it. */
interface Script {
  id: string;
  command: string;
  cwd?: string;
  gap: number;
  lines: string[];
  exitCode: number;
}

const TEST_LINES = [
  "> vitest run",
  "",
  " RUN  v3.2.4 ~/app",
  "",
  " ✓ src/billing/invoice.test.ts (12 tests) 41ms",
  " ✓ src/billing/tax.test.ts (8 tests) 22ms",
  " ✓ src/billing/proration.test.ts (14 tests) 63ms",
  " ✓ src/accounts/plan.test.ts (6 tests) 18ms",
  " ✓ src/accounts/seats.test.ts (9 tests) 27ms",
  " ✓ src/agents/schedule.test.ts (11 tests) 35ms",
  " ✓ src/agents/runner.test.ts (17 tests) 88ms",
  " ✗ src/billing/refund.test.ts (5 tests | 1 failed) 31ms",
  "   × refunds a partial month at the old rate",
  "     → expected 41.67 to be 41.66",
  "",
  " ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯",
  "",
  " FAIL  src/billing/refund.test.ts > refunds a partial month at the old rate",
  " AssertionError: expected 41.67 to be 41.66",
  "  ❯ src/billing/refund.test.ts:28:31",
  "     26|     const refund = prorate(plan, { from, to });",
  "     27|",
  "     28|     expect(refund.total).toBe(41.66);",
  "       |                          ^",
  "",
  " Test Files  1 failed | 7 passed (8)",
  "      Tests  1 failed | 81 passed (82)",
  "   Duration  1.94s",
];

const BUILD_LINES = [
  "> next build",
  "",
  "   ▲ Next.js 16.4.0",
  "",
  "   Creating an optimized production build ...",
  ...Array.from({ length: 36 }, (_, i) => `   Compiling route ${i + 1} of 36 ...`),
  " ✓ Compiled successfully in 14.2s",
  "   Collecting page data ...",
  " ✓ Generating static pages (36/36)",
];

const SCRIPTS: Script[] = [
  {
    id: "install",
    command: "npm ci",
    cwd: "~/app",
    gap: 220,
    lines: ["", "added 812 packages, and audited 813 packages in 4s", "", "214 packages are looking for funding", "  run `npm fund` for details", "", "found 0 vulnerabilities"],
    exitCode: 0,
  },
  { id: "lint", command: "npm run lint", cwd: "~/app", gap: 260, lines: ["> eslint .", "", "✔ No problems found"], exitCode: 0 },
  { id: "test", command: "npm test", cwd: "~/app", gap: 140, lines: TEST_LINES, exitCode: 1 },
  { id: "build", command: "npm run build", cwd: "~/app", gap: 420, lines: BUILD_LINES, exitCode: 0 },
];

/** Where the demo is: which command runs, since when, and the rows so far. */
interface Demo {
  index: number;
  startedAt: number;
  commands: TerminalCommand[];
}

function queuedAll(): TerminalCommand[] {
  return SCRIPTS.map((s) => ({ id: s.id, command: s.command, cwd: s.cwd, status: "queued" }));
}

function seconds(ms: number) {
  return `${(ms / 1000).toFixed(1)}s`;
}

function startDemo(now: number): Demo {
  const commands = queuedAll();
  commands[0] = { ...commands[0], status: "running", startedAt: now, output: [] };
  return { index: 0, startedAt: now, commands };
}

/** Streams the running command's lines on its script's beat; when they run out it ends and the next starts. */
function advance(demo: Demo, now: number): Demo {
  const script = SCRIPTS[demo.index];
  if (!script) return demo;
  const current = demo.commands[demo.index];
  if (current.status !== "running") return demo;
  const due = Math.min(script.lines.length, Math.floor((now - demo.startedAt) / script.gap));
  const have = current.output?.length ?? 0;
  const commands = [...demo.commands];
  if (due > have) {
    commands[demo.index] = { ...current, output: script.lines.slice(0, due) };
    return { ...demo, commands };
  }
  if (have < script.lines.length || now - demo.startedAt < (script.lines.length + 1) * script.gap) return demo;
  commands[demo.index] = {
    ...current,
    status: script.exitCode === 0 ? "done" : "failed",
    exitCode: script.exitCode,
    duration: seconds(now - demo.startedAt),
  };
  const next = demo.index + 1;
  if (next < SCRIPTS.length) commands[next] = { ...commands[next], status: "running", startedAt: now, output: [] };
  return { index: next, startedAt: now, commands };
}

const STATIC: TerminalCommand[] = [
  { id: "a", command: "npm ci", status: "done", duration: "4.1s", output: ["added 812 packages in 4s", "found 0 vulnerabilities"] },
  { id: "b", command: "npm test", status: "failed", exitCode: 1, duration: "1.9s", output: TEST_LINES },
  { id: "c", command: "npm run build", status: "stopped", duration: "6.3s", output: BUILD_LINES.slice(0, 9) },
  { id: "d", command: "npm run deploy", status: "queued" },
];
const noop = () => {};

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Every status",
    about: "Queued, done, failed with its exit code, and stopped. Each is an icon plus a word. Long output folds after 12 lines behind Show all.",
    code: `<TerminalStream commands={commands} />`,
    render: <TerminalStream commands={STATIC} />,
  },
  {
    title: "Running, with Stop",
    about: "A running command shimmers Running…, ticks a live timer from startedAt and, with onStop, shows a Stop icon button next to the copy buttons. Its output follows the newest line until you scroll up.",
    code: `<TerminalStream commands={[{ id: "build", command: "npm run build", status: "running", startedAt, output }]} onStop={stop} />`,
    render: <TerminalStream commands={[{ id: "r", command: "npm run build", status: "running", output: BUILD_LINES.slice(0, 18) }]} onStop={noop} />,
  },
  {
    title: "Fold height and open height",
    about: "foldAfter sets how many lines show before Show all. maxHeight caps open output, which then scrolls inside.",
    code: `<TerminalStream commands={commands} foldAfter={6} maxHeight={320} prompt="›" label="Deploy log" />`,
    render: <TerminalStream commands={STATIC.slice(1, 2)} foldAfter={6} maxHeight={320} prompt="›" label="Deploy log" />,
  },
];

export function TerminalStreamDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [demo, setDemo] = useState<Demo>(() => ({ index: -1, startedAt: 0, commands: queuedAll() }));

  // Start after mount (times come from the client clock), then stream on a short beat.
  useEffect(() => {
    const first = window.setTimeout(() => setDemo(startDemo(Date.now())), 400);
    const id = window.setInterval(() => setDemo((d) => advance(d, Date.now())), 60);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  // Stop: the command ends as stopped and the next one (if any) starts.
  function stop(id: string) {
    const now = Date.now();
    setDemo((d) => {
      const index = d.commands.findIndex((c) => c.id === id);
      if (index !== d.index || d.commands[index].status !== "running") return d;
      const commands = [...d.commands];
      commands[index] = { ...commands[index], status: "stopped", duration: seconds(now - d.startedAt) };
      const next = index + 1;
      if (next < SCRIPTS.length) commands[next] = { ...commands[next], status: "running", startedAt: now, output: [] };
      return { index: next, startedAt: now, commands };
    });
  }

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>TerminalStream</h2>
        <p className={styles.lede}>Shell commands an agent runs, with output streaming in. Not ToolCallCard.</p>
      </header>

      <section className={styles.master} aria-labelledby="terminalstream-master">
        <div className={styles.masterHeader}>
          <h2 id="terminalstream-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Four commands play through: install and lint pass, the tests fail with exit 1, and the build runs long, so stop it.
            Scroll up in a running log to stop following it; scroll back down to follow again.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <div className={agentDoc.trail}>
                    <TerminalStream commands={demo.commands} onStop={stop} />
                  </div>
                  <DemoActions actions={[{ label: "Replay", icon: "RotateCcw", onClick: () => setDemo(startDemo(Date.now())) }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Append lines to a command&apos;s output as they arrive; strip ANSI codes first. Set status to done or failed
                  (with exitCode) when it exits, and to stopped after onStop ends the process. Only status changes are
                  announced to screen readers.
                </p>
              </div>
              <CodeBlock
                code={`<TerminalStream
  commands={[
    { id: "install", command: "npm ci", status: "done", duration: "4.1s", output },
    { id: "test", command: "npm test", status: "running", startedAt, output },
  ]}
  onStop={stopCommand}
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
                  <div className={agentDoc.trail}>{doc.render}</div>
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
