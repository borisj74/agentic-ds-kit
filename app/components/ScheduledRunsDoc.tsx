"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ScheduledRuns } from "agentic-ds-kit";
import type { ScheduledRun } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The live row runs every LOOP ms and each run takes RUN_FOR ms, so the preview shows a run start and finish. */
const LIVE_ID = "triage";
const LOOP = 15 * SECOND;
const RUN_FOR = 3 * SECOND;

function startRuns(now: number): ScheduledRun[] {
  return [
    {
      id: "digest",
      name: "Daily digest",
      schedule: "Weekdays at 9:00",
      state: "active",
      nextRunAt: now + 4 * MINUTE + 20 * SECOND,
      lastRun: { result: "done", at: now - 21 * HOUR },
    },
    {
      id: LIVE_ID,
      name: "Inbox triage",
      schedule: "Every 15 seconds",
      state: "active",
      nextRunAt: now + 6 * SECOND,
      lastRun: { result: "done", at: now - 9 * SECOND },
    },
    {
      id: "sweep",
      name: "Invoice sweep",
      schedule: "Every hour",
      state: "paused",
      lastRun: { result: "failed", at: now - 2 * HOUR },
    },
    {
      id: "scoring",
      name: "Lead scoring",
      schedule: "Every day at 18:00",
      state: "active",
      nextRunAt: now + 5 * HOUR + 12 * MINUTE,
      lastRun: { result: "failed", at: now - 40 * MINUTE },
    },
    {
      id: "backup",
      name: "Backup check",
      schedule: "Sundays at 2:00",
      state: "active",
      nextRunAt: now + 3 * DAY + 4 * HOUR,
      lastRun: { result: "skipped", at: now - 4 * DAY },
    },
  ];
}

/** Lead scoring fails whenever it runs, so the demo shows the cross draw in too. */
const FAILS = "scoring";

/** A run in progress: when it ends, and the next run to go back to (a Run now keeps the schedule). */
type InFlight = Record<string, { endsAt: number; nextRunAt?: number }>;

/**
 * Inbox triage starts on its own when its next run comes due. Any run in progress finishes RUN_FOR
 * later: done, or failed for Lead scoring.
 */
function advance(runs: ScheduledRun[], flight: InFlight, now: number): { runs: ScheduledRun[]; flight: InFlight } {
  let changed = false;
  const nextFlight: InFlight = { ...flight };
  const next = runs.map((run) => {
    if (run.id === LIVE_ID && run.state === "active" && run.nextRunAt !== undefined && run.nextRunAt <= now) {
      changed = true;
      nextFlight[run.id] = { endsAt: now + RUN_FOR, nextRunAt: now + LOOP };
      return { ...run, state: "running" as const };
    }
    const f = flight[run.id];
    if (run.state === "running" && f && f.endsAt <= now) {
      changed = true;
      delete nextFlight[run.id];
      const result = run.id === FAILS ? ("failed" as const) : ("done" as const);
      return { ...run, state: "active" as const, nextRunAt: f.nextRunAt, lastRun: { result, at: now } };
    }
    return run;
  });
  return changed ? { runs: next, flight: nextFlight } : { runs, flight };
}

/** A fixed clock for the static variants, so their times never drift. */
const FIXED_NOW = Date.UTC(2026, 11, 3, 8, 56);
const FIXED = startRuns(FIXED_NOW);
const noop = () => {};

const RUNS_CODE = `runs={[
    { id: "digest", name: "Daily digest", schedule: "Weekdays at 9:00", state: "active", nextRunAt, lastRun: { result: "done", at } },
    { id: "sweep", name: "Invoice sweep", schedule: "Every hour", state: "paused", lastRun: { result: "failed", at } },
  ]}`;

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Paused — no next run",
    about: "A paused row's Switch is off, its text is muted, and it says Paused where the next run was. It keeps its last result.",
    code: `<ScheduledRuns runs={[{ id: "sweep", name: "Invoice sweep", schedule: "Every hour", state: "paused", lastRun }]} onPause={pause} onResume={resume} />`,
    render: <ScheduledRuns now={FIXED_NOW} runs={FIXED.filter((run) => run.id === "sweep")} onPause={noop} onResume={noop} />,
  },
  {
    title: "Failed and skipped",
    about: "The last result is an icon plus a word: a failed run is also said in danger text, a skipped one in quiet text.",
    code: `<ScheduledRuns runs={runs} onPause={pause} onResume={resume} />`,
    render: (
      <ScheduledRuns
        now={FIXED_NOW}
        runs={FIXED.filter((run) => run.id === "scoring" || run.id === "backup")}
        onPause={noop}
        onResume={noop}
      />
    ),
  },
  {
    title: "Running",
    about: "A run in progress says Running… in ShimmerText, shows no next run and disables its Run now. When it finishes live, its check draws in.",
    code: `<ScheduledRuns runs={[{ ...run, state: "running" }]} onPause={pause} onResume={resume} onRunNow={runNow} />`,
    render: (
      <ScheduledRuns
        now={FIXED_NOW}
        runs={[{ ...FIXED[1], state: "running" }]}
        onPause={noop}
        onResume={noop}
        onRunNow={noop}
      />
    ),
  },
  {
    title: "Read only and empty",
    about: "Without onPause, onResume, onRunNow and onCreate the Card is read only: no Switch, no buttons. With no runs the list shows a kit Empty; pass empty to word it.",
    code: `<ScheduledRuns runs={runs} />
<ScheduledRuns runs={[]} empty={{ title: "No scheduled runs", description: "Schedule a task to see it here." }} />`,
    render: (
      <div className={agentDoc.row}>
        <ScheduledRuns className={agentDoc.full} now={FIXED_NOW} runs={FIXED.slice(0, 2)} />
        <ScheduledRuns
          className={agentDoc.full}
          runs={[]}
          empty={{ title: "No scheduled runs", description: "Schedule a task to see it here.", icon: "CalendarDays" }}
        />
      </div>
    ),
  },
];

export function ScheduledRunsDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [demo, setDemo] = useState(() => ({ runs: startRuns(Date.now()), flight: {} as InFlight }));
  const [created, setCreated] = useState(0);
  const runs = demo.runs;

  // Drives the demo: Inbox triage starts on its own, and every run in progress finishes.
  useEffect(() => {
    const id = window.setInterval(() => setDemo((d) => advance(d.runs, d.flight, Date.now())), 250);
    return () => window.clearInterval(id);
  }, []);

  function update(id: string, change: (run: ScheduledRun, now: number) => ScheduledRun) {
    const now = Date.now();
    setDemo((d) => ({ ...d, runs: d.runs.map((run) => (run.id === id ? change(run, now) : run)) }));
  }

  function pause(id: string) {
    update(id, (run) => ({ ...run, state: "paused" }));
  }

  function resume(id: string) {
    update(id, (run, now) => ({
      ...run,
      state: "active",
      nextRunAt: run.nextRunAt && run.nextRunAt > now ? run.nextRunAt : now + (id === LIVE_ID ? LOOP : HOUR),
    }));
  }

  function runNow(id: string) {
    const now = Date.now();
    setDemo((d) => {
      const run = d.runs.find((r) => r.id === id);
      if (!run || run.state === "running") return d;
      return {
        runs: d.runs.map((r) => (r.id === id ? { ...r, state: "running" as const } : r)),
        flight: { ...d.flight, [id]: { endsAt: now + RUN_FOR, nextRunAt: run.state === "paused" ? undefined : run.nextRunAt } },
      };
    });
  }

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>ScheduledRuns</h2>
        <p className={styles.lede}>Recurring agent runs: when each runs next and how it last went. Not RunningNow.</p>
      </header>

      <section className={styles.master} aria-labelledby="scheduledruns-master">
        <div className={styles.masterHeader}>
          <h2 id="scheduledruns-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Inbox triage runs every 15 seconds. Run now on any row (Lead scoring fails), switch a schedule off and on, and
            hover or focus a row for the exact time.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <div className={agentDoc.trail}>
                    <ScheduledRuns
                      runs={runs}
                      onPause={pause}
                      onResume={resume}
                      onRunNow={runNow}
                      onCreate={() => setCreated((n) => n + 1)}
                    />
                  </div>
                  <p className={styles.masterSummary} aria-live="polite">
                    {created > 0 ? `onCreate called ${created === 1 ? "once" : `${created} times`}; open your own form here.` : null}
                  </p>
                  <DemoActions
                    onReset={() => {
                      setDemo({ runs: startRuns(Date.now()), flight: {} });
                      setCreated(0);
                    }}
                  />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Write the schedule in plain words; the kit does not parse cron. Pass nextRunAt and lastRun as epoch ms and
                  the list counts down on its own clock, or pass now to drive it. Times render after mount, so server and
                  client markup match.
                </p>
              </div>
              <CodeBlock
                code={`<ScheduledRuns
  ${RUNS_CODE}
  onPause={pause}
  onResume={resume}
  onRunNow={runNow}
  onCreate={openNewSchedule}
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
