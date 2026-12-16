"use client";

import { useState } from "react";
import { AgentSteering } from "agentic-ds-kit";
import type { AgentSteeringStatus } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";
import { useDemoPlay } from "./useDemoPlay";

const BASE = { name: "Billing refactor", meta: "step 6 · editing invoice.ts", elapsed: "02:14" };
const SUGGESTIONS = ["Focus on refunds", "Skip the docs", "Smaller PRs"];
const CONFIRM = { title: "Stop this run?", description: "2 files are half-edited. Stopping leaves them as they are; nothing is rolled back." };
const PAUSE_NOTE = "Pause finishes step 6 first";
const noop = () => {};
/** Every demo at the picked board's width (576); the kit component itself fills its parent. */
const W = agentDoc.frameDrawerLg;

// The preview plays one steer: the composer is ready, a steer is typed, it sends, then it lands and the
// applied line fades in. Only that last change moves. Touching the card stops the play and hands it over.
type Frame = { value: string; sending: boolean; applied?: string };
const STEER = "Focus on refunds, leave tax for later";
const PLAY_FRAMES: Frame[] = [
  { value: "", sending: false },
  { value: STEER, sending: false },
  { value: STEER, sending: true },
  { value: "", sending: false, applied: "focus on refunds, leave tax for later · 14:03" },
];

export function AgentSteeringDoc() {
  const play = useDemoPlay(PLAY_FRAMES, 1200);
  const [status, setStatus] = useState<AgentSteeringStatus>("running");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [applied, setApplied] = useState<string | undefined>();

  /** The first touch takes over from the play, starting from the frame on screen. */
  function takeOver() {
    if (!play.playing) return;
    setText(play.frame.value);
    setSending(play.frame.sending);
    setApplied(play.frame.applied);
    play.stop();
  }

  function steer(value: string) {
    takeOver();
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setApplied(`${value.toLowerCase()} · 14:03`);
      setText("");
    }, 900);
  }

  return (
    <AgentDocFrame
      id="agentsteering"
      name="AgentSteering"
      lede="Redirect, pause or stop a running agent. Not DecisionCard. Not AgentPlan."
      summary="One steer plays through; Replay runs it again. Type a steer and press Enter, or pause, resume and stop (confirmed in an AlertDialog)."
      preview={
        <AgentSteering
          className={W}
          {...BASE}
          status={play.playing ? "running" : status}
          value={play.playing ? play.frame.value : text}
          onValueChange={(next) => {
            takeOver();
            setText(next);
          }}
          onSteer={steer}
          sending={play.playing ? play.frame.sending : sending}
          applied={play.playing ? play.frame.applied : applied}
          suggestions={SUGGESTIONS}
          onPause={() => {
            takeOver();
            setStatus("paused");
          }}
          pauseNote={PAUSE_NOTE}
          onResume={() => setStatus("running")}
          onStop={() => {
            takeOver();
            setStatus("stopped");
          }}
          stopConfirm={CONFIRM}
          stoppedNote="Stopped by you · 14:05 · 2 files left as edited"
          onOpenTrail={noop}
        />
      }
      actions={[
        {
          label: "Replay",
          icon: "Play",
          onClick: () => {
            setStatus("running");
            setApplied(undefined);
            setSending(false);
            setText("");
            play.replay();
          },
        },
      ]}
      usage="AgentSteering redirects a run in a sentence. The composer and its quick steers lead; quick steers are soft so they read apart from Pause and Stop. pauseNote says what Pause does, beside it. Send is the one solid primary; Stop is outline danger and confirms in a kit AlertDialog when work can't be undone."
      code={`<AgentSteering
  name="Billing refactor"
  meta="step 6 · editing invoice.ts"
  elapsed="02:14"
  value={text}
  onValueChange={setText}
  onSteer={steer}
  suggestions={["Focus on refunds", "Skip the docs", "Smaller PRs"]}
  onPause={pause}
  pauseNote="Pause finishes step 6 first"
  onStop={stop}
  stopConfirm={{ title: "Stop this run?", description: "2 files are half-edited." }}
/>`}
      variants={[
        {
          title: "Running — composer ready",
          about: "Quick steers are soft sm Buttons that fill the composer. Send stays off until there is text.",
          code: `<AgentSteering … suggestions={suggestions} onSteer={steer} />`,
          render: <AgentSteering className={W} {...BASE} suggestions={SUGGESTIONS} onSteer={noop} onValueChange={noop} onPause={noop} onStop={noop} />,
        },
        {
          title: "Submitting a steer",
          about: "sending spins the send button and marks the card aria-busy.",
          code: `<AgentSteering … value="Focus on refunds, leave tax for later" sending />`,
          render: <AgentSteering className={W} {...BASE} value="Focus on refunds, leave tax for later" sending onPause={noop} onStop={noop} />,
        },
        {
          title: "Steering applied",
          about: "applied confirms what landed and when. Quick steers stay so the next steer is one click.",
          code: `<AgentSteering … applied="focus on refunds · 14:03" />`,
          render: <AgentSteering className={W} {...BASE} applied="focus on refunds · 14:03" suggestions={SUGGESTIONS} onSteer={noop} onValueChange={noop} onPause={noop} onStop={noop} />,
        },
        {
          title: "Pause note — the agent can send messages",
          about:
            "pauseNote says what Pause does, beside it in the footer, and describes the button for screen readers. When the agent can send messages, always pass stopConfirm so Stop asks first.",
          code: `<AgentSteering name="Dunning agent" … pauseNote="Finishes the draft, sends nothing" stopConfirm={{ title: "Stop this run?", description: "2 reminders are already sent and stay sent." }} />`,
          render: (
            <AgentSteering
              className={W}
              name="Dunning agent"
              meta="Step 4 of 7 · drafting a reminder for INV-1842"
              elapsed="02:14"
              suggestions={["Email only, no calls", "Hold refunds for today", "Softer tone"]}
              pauseNote="Finishes the draft, sends nothing"
              stopConfirm={{ title: "Stop this run?", description: "2 reminders are already sent and stay sent. The draft for INV-1842 is discarded." }}
              onSteer={noop}
              onValueChange={noop}
              onPause={noop}
              onStop={noop}
            />
          ),
        },
        {
          title: "Paused",
          about: "Paused swaps Pause for Resume; the composer takes a note for the resume.",
          code: `<AgentSteering … status="paused" onResume={resume} />`,
          render: <AgentSteering className={W} {...BASE} status="paused" onSteer={noop} onResume={noop} onStop={noop} />,
        },
        {
          title: "Stopped",
          about: "Stopped shows who stopped it and what was left, with Open trail.",
          code: `<AgentSteering … status="stopped" stoppedNote="Stopped by you · 14:05 · 2 files left as edited" onOpenTrail={openTrail} />`,
          render: <AgentSteering className={W} {...BASE} status="stopped" stoppedNote="Stopped by you · 14:05 · 2 files left as edited" onOpenTrail={noop} />,
        },
        {
          title: "Disabled — agent already finished",
          about: "done turns steering off and keeps the layout.",
          code: `<AgentSteering … status="done" suggestions={suggestions} />`,
          render: <AgentSteering className={W} {...BASE} status="done" suggestions={SUGGESTIONS} />,
        },
        {
          title: "Error — steer not delivered",
          about: "error keeps the text and offers Retry.",
          code: `<AgentSteering … value="Focus on refunds" error="Couldn't reach the agent. Your text is kept." onRetry={retry} />`,
          render: <AgentSteering className={W} {...BASE} value="Focus on refunds" error="Couldn't reach the agent. Your text is kept." onRetry={noop} onSteer={noop} onPause={noop} onStop={noop} />,
        },
        {
          title: "Loading",
          about: "loading shows skeletons.",
          code: `<AgentSteering name="Billing refactor" loading />`,
          render: <AgentSteering className={W} {...BASE} loading />,
        },
      ]}
    />
  );
}
