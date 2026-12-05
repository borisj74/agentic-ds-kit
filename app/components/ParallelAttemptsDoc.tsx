"use client";

import { useEffect, useState } from "react";
import { ParallelAttempts, type ParallelAttempt } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

const noop = () => {};

const TICK_MS = 400;

interface Racer {
  id: string;
  label: string;
  model: string;
  /** Percent gained per tick. */
  speed: number;
  /** Fails when it reaches this percent. */
  failAt?: number;
  summary: string;
  cost: string;
  /** The live step, by progress. */
  steps: [number, string][];
}

const RACERS: Racer[] = [
  {
    id: "opus",
    label: "Opus 5.5",
    model: "claude-opus-5-5",
    speed: 7,
    summary: "Churn rose 2 points in Q3, almost all from annual plans that were not renewed after the price change.",
    cost: "$0.42",
    steps: [[0, "Reading the report"], [35, "Comparing plans"], [70, "Writing the summary"]],
  },
  {
    id: "sonnet",
    label: "Sonnet 5.5",
    model: "claude-sonnet-5-5",
    speed: 10,
    summary: "Q3 churn is up 2 points. Annual plans drive it; monthly churn is flat.",
    cost: "$0.09",
    steps: [[0, "Reading the report"], [40, "Pulling the churn table"], [75, "Writing the summary"]],
  },
  {
    id: "haiku",
    label: "Haiku 5.5",
    model: "claude-haiku-5-5",
    speed: 12,
    failAt: 48,
    summary: "Stopped: the report's second table could not be read.",
    cost: "$0.01",
    steps: [[0, "Reading the report"], [30, "Parsing the tables"]],
  },
];

interface RaceState {
  progress: Record<string, number>;
  ticks: number;
  /** Bumped by Replay so the race starts over. */
  run: number;
}

const START: RaceState = { progress: Object.fromEntries(RACERS.map((r) => [r.id, 0])), ticks: 0, run: 0 };

function statusOf(racer: Racer, progress: number): ParallelAttempt["status"] {
  if (racer.failAt !== undefined && progress >= racer.failAt) return "failed";
  return progress >= 100 ? "done" : "running";
}

function stepAt(racer: Racer, progress: number) {
  return racer.steps.filter(([from]) => progress >= from).at(-1)?.[1];
}

function advance(state: RaceState): RaceState {
  const progress = { ...state.progress };
  for (const racer of RACERS) {
    if (statusOf(racer, progress[racer.id]) !== "running") continue;
    progress[racer.id] = Math.min(racer.failAt ?? 100, progress[racer.id] + racer.speed);
  }
  return { ...state, progress, ticks: state.ticks + 1 };
}

function clock(ticks: number) {
  const seconds = Math.round((ticks * TICK_MS) / 1000);
  return `0:${String(seconds).padStart(2, "0")}`;
}

/** Three attempts race on one task: Haiku fails, Sonnet finishes first, then Opus. */
function useRaceDemo() {
  const [state, setState] = useState<RaceState>(START);
  const [picked, setPicked] = useState<string | null>(null);
  const [finishedAt, setFinishedAt] = useState<Record<string, number>>({});
  const live = RACERS.some((racer) => statusOf(racer, state.progress[racer.id]) === "running");

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setState(advance), TICK_MS);
    return () => window.clearInterval(timer);
  }, [live, state.run]);

  // Each attempt's time is the clock when it settled.
  const settled = RACERS.filter((racer) => statusOf(racer, state.progress[racer.id]) !== "running" && finishedAt[racer.id] === undefined);
  if (settled.length) {
    setFinishedAt((times) => ({ ...times, ...Object.fromEntries(settled.map((racer) => [racer.id, state.ticks])) }));
  }

  const attempts: ParallelAttempt[] = RACERS.map((racer) => {
    const progress = state.progress[racer.id];
    const status = statusOf(racer, progress);
    const time = finishedAt[racer.id];
    return {
      id: racer.id,
      label: racer.label,
      model: racer.model,
      status,
      progress,
      summary: status === "running" ? stepAt(racer, progress) : racer.summary,
      cost: status === "running" ? undefined : racer.cost,
      duration: time === undefined ? undefined : clock(time),
    };
  });

  return {
    attempts,
    picked,
    run: state.run,
    pick: setPicked,
    replay: () => {
      setPicked(null);
      setFinishedAt({});
      setState((s) => ({ ...START, run: s.run + 1 }));
    },
  };
}

const DONE: ParallelAttempt[] = [
  { id: "opus", label: "Opus 5.5", model: "claude-opus-5-5", status: "done", summary: "Churn rose 2 points, almost all from annual plans.", cost: "$0.42", duration: "0:06" },
  { id: "sonnet", label: "Sonnet 5.5", model: "claude-sonnet-5-5", status: "done", summary: "Q3 churn is up 2 points; monthly churn is flat.", cost: "$0.09", duration: "0:04" },
  { id: "haiku", label: "Haiku 5.5", model: "claude-haiku-5-5", status: "failed", summary: "Stopped: the second table could not be read.", cost: "$0.01", duration: "0:02" },
];

export function ParallelAttemptsDoc() {
  const demo = useRaceDemo();
  return (
    <AgentDocFrame
      frame="full"
      id="parallelattempts"
      name="ParallelAttempts"
      lede="Several models or approaches on one task, one row each. Keep the best one."
      summary="Each row shows the live step while it runs, then the result in the same place, with status, progress as text, cost and time. Use this one marks the winner; the other rows fade and fold where they stand into one line you can open to pick again, and Undo takes the pick back."
      preview={
        <div key={demo.run} className={agentDoc.stack}>
          <ParallelAttempts title="Summarise the Q3 churn report" icon="FileText" attempts={demo.attempts} picked={demo.picked} onPick={demo.pick} />
        </div>
      }
      actions={[{ label: "Replay", icon: "Play", onClick: demo.replay }]}
      usage="Pass every attempt with its status (running, done or failed); picked is not a status, it comes from picked or defaultPicked. Only done attempts offer Use this one, an outline neutral button, so the page keeps its one solid primary. Progress shows as text beside Running; pass the live step as summary while it runs and the result once it settles. Only live changes move: Running shimmers, a finished check draws, the first to finish gets a quiet First badge (Picked replaces it on the winner), and a pick folds the others. One polite live region says only finished, failed and picked. Translate the words with KitLabelsProvider (useThisOne, attemptPicked, attemptFirst, otherAttempts, discard, undo)."
      code={`<ParallelAttempts
  title="Summarise the Q3 churn report"
  icon="FileText"
  attempts={attempts}
  picked={picked}
  onPick={setPicked}
  onDiscard={discard}
/>`}
      variants={[
        {
          title: "All settled",
          about: "Two finished, one failed. Failed has no Use this one; Discard shows with onDiscard.",
          code: `<ParallelAttempts title="Summarise the Q3 churn report" attempts={attempts} onPick={setPicked} onDiscard={discard} />`,
          render: <ParallelAttempts title="Summarise the Q3 churn report" attempts={DONE} onPick={noop} onDiscard={noop} />,
        },
        {
          title: "Picked",
          about: "The winner keeps a Picked badge and Undo. The others fold into one line; open it to pick another.",
          code: `<ParallelAttempts title="Summarise the Q3 churn report" attempts={attempts} defaultPicked="sonnet" onPick={setPicked} />`,
          render: <ParallelAttempts title="Summarise the Q3 churn report" attempts={DONE} defaultPicked="sonnet" onPick={noop} />,
        },
        {
          title: "Running",
          about: "Running shimmers with progress as text; the summary is the live step. Nothing can be picked yet.",
          code: `<ParallelAttempts title="Refactor the billing module" attempts={running} onPick={setPicked} />`,
          render: (
            <ParallelAttempts
              title="Refactor the billing module"
              attempts={[
                { id: "a", label: "Split by feature", status: "running", progress: 34, summary: "Mapping the modules" },
                { id: "b", label: "Extract services", status: "running", progress: 71, summary: "Moving invoice code" },
              ]}
              onPick={noop}
            />
          ),
        },
      ]}
    />
  );
}
