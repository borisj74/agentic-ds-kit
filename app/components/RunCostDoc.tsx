"use client";

import { useEffect, useState } from "react";
import { RunCost, type RunCostStatus } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

const noop = () => {};

const START_CAP = 10;
const RAISED_CAP = 20;
const PAUSE_AT = 80;
/** Near cap from 70% of the cap; the run pauses at PAUSE_AT. */
const NEAR_AT = 70;
/** The run finishes here, after the cap is raised. */
const FINAL = 12.6;
const STEP = 0.35;
const TICK_MS = 450;

interface RunState {
  spent: number;
  cap: number;
  status: RunCostStatus;
  /** Bumped by Replay so the timers start over. */
  run: number;
  /** The demo raises the cap and resumes once by itself; a click does it sooner. */
  raised: boolean;
}

const START: RunState = { spent: 0, cap: START_CAP, status: "running", run: 0, raised: false };

/** One step of spend: near cap past NEAR_AT, paused at PAUSE_AT, done at FINAL. */
function advance(state: RunState): RunState {
  if (state.status !== "running" && state.status !== "near-cap") return state;
  const pausePoint = (state.cap * PAUSE_AT) / 100;
  const next = Math.round((state.spent + STEP) * 100) / 100;
  if (state.raised && next >= FINAL) return { ...state, spent: FINAL, status: "done" };
  if (next >= pausePoint) return { ...state, spent: pausePoint, status: "paused" };
  return { ...state, spent: next, status: next >= (state.cap * NEAR_AT) / 100 ? "near-cap" : "running" };
}

/** The docs run: spend ticks up, crosses near cap, pauses at the tick, the cap is raised, it resumes and finishes. */
function useRunDemo() {
  const [state, setState] = useState<RunState>(START);
  const live = state.status === "running" || state.status === "near-cap";

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setState(advance), TICK_MS);
    return () => window.clearInterval(timer);
  }, [live, state.run]);

  // Paused at the tick: raise the cap after a beat (the fill eases down, the tick stays), then resume.
  useEffect(() => {
    if (state.status !== "paused" || state.raised) return;
    const raise = window.setTimeout(() => setState((s) => ({ ...s, cap: RAISED_CAP, raised: true })), 1600);
    return () => window.clearTimeout(raise);
  }, [state.status, state.raised, state.run]);

  useEffect(() => {
    if (state.status !== "paused" || !state.raised) return;
    const resume = window.setTimeout(() => setState((s) => (s.status === "paused" ? { ...s, status: "running" } : s)), 1400);
    return () => window.clearTimeout(resume);
  }, [state.status, state.raised, state.run]);

  return {
    state,
    raiseCap: () => setState((s) => ({ ...s, cap: s.raised ? s.cap + START_CAP : RAISED_CAP, raised: true })),
    pause: () => setState((s) => ({ ...s, status: "paused" })),
    resume: () => setState((s) => ({ ...s, status: s.spent >= (s.cap * PAUSE_AT) / 100 ? s.status : "running" })),
    replay: () => setState((s) => ({ ...START, run: s.run + 1 })),
  };
}

export function RunCostDoc() {
  const demo = useRunDemo();
  const { state } = demo;
  return (
    <AgentDocFrame
      frame="md"
      id="runcost"
      name="RunCost"
      lede="What one agent run is costing as it goes. Not plan usage. Not ContextWindow."
      summary="Spend ticks up on a kit Meter. A thin tick marks where the run pauses; near it the card warns and offers Raise cap. Raising the cap keeps the tick where it is and the fill eases down to its new share, so there is more room."
      preview={
        <div key={state.run} className={agentDoc.stack}>
          <RunCost
            spent={state.spent}
            cap={state.cap}
            pauseAt={PAUSE_AT}
            currency="USD"
            status={state.status}
            onRaiseCap={demo.raiseCap}
            onPause={demo.pause}
            onResume={demo.resume}
          />
        </div>
      }
      actions={[{ label: "Replay", icon: "Play", onClick: demo.replay }]}
      usage="RunCost is one run's spend against its cap. Pass spent and cap as amounts, not a percent, and set status yourself: near-cap and paused show Raise cap, paused shows Resume, done has no actions. Raise cap passes the new cap back; the tick stays at pauseAt% of it. Change pauseAt to move the tick. State words come with an icon, never colour alone. One polite live region announces only near cap, paused at cap and cap raised; translate them with KitLabelsProvider (runNearCap, runPausedAtCap, runCapRaised, runPausesAt)."
      code={`<RunCost
  spent={7.35}
  cap={10}
  pauseAt={80}
  currency="USD"
  status="near-cap"
  onRaiseCap={raiseCap}
  onPause={pause}
/>`}
      variants={[
        {
          title: "Running",
          about: "Running shimmers; Pause shows with onPause.",
          code: `<RunCost spent={3.1} cap={10} status="running" onPause={pause} />`,
          render: <RunCost spent={3.1} cap={10} status="running" onPause={noop} />,
        },
        {
          title: "Near cap",
          about: "Near cap in warning text with an icon, a warning fill, and Raise cap as the main action.",
          code: `<RunCost spent={7.4} cap={10} status="near-cap" onRaiseCap={raiseCap} onPause={pause} />`,
          render: <RunCost spent={7.4} cap={10} status="near-cap" onRaiseCap={noop} onPause={noop} />,
        },
        {
          title: "Paused at cap",
          about: "At the tick: a short muted line with Raise cap and Resume. A manual pause below the tick shows Paused only.",
          code: `<RunCost spent={8} cap={10} status="paused" onRaiseCap={raiseCap} onResume={resume} />`,
          render: <RunCost spent={8} cap={10} status="paused" onRaiseCap={noop} onResume={noop} />,
        },
        {
          title: "Done",
          about: "The final total and no actions.",
          code: `<RunCost spent={12.6} cap={20} currency="USD" status="done" />`,
          render: <RunCost spent={12.6} cap={20} currency="USD" status="done" />,
        },
        {
          title: "Pause point and unit",
          about: "pauseAt moves the tick (here 60%); without currency the amounts take unit.",
          code: `<RunCost spent={420} cap={1000} pauseAt={60} unit="credits" onPause={pause} />`,
          render: <RunCost spent={420} cap={1000} pauseAt={60} unit="credits" onPause={noop} />,
        },
      ]}
    />
  );
}
