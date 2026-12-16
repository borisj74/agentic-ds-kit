"use client";

import { useState } from "react";
import { ExperimentCard, type ExperimentVariant } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";
import { useDemoPlay } from "./useDemoPlay";

const RUNNING: ExperimentVariant[] = [
  { id: "a", label: "Checkout v1", traffic: 50, value: "4.1%" },
  { id: "b", label: "Checkout v2", traffic: 50, value: "4.6%", isLeading: true },
];
const WON: ExperimentVariant[] = [
  { id: "a", label: "Checkout v1", traffic: 50, value: "4.1%" },
  { id: "b", label: "Checkout v2", traffic: 50, value: "4.6%", isWinner: true },
];
const TIED: ExperimentVariant[] = [
  { id: "a", label: "Checkout v1", traffic: 50, value: "4.3%" },
  { id: "b", label: "Checkout v2", traffic: 50, value: "4.4%" },
];
const STOPPED: ExperimentVariant[] = [
  { id: "a", label: "Checkout v1", traffic: 50, value: "4.0%" },
  { id: "b", label: "Checkout v2", traffic: 50, value: "3.2%" },
];
const DRAFT: ExperimentVariant[] = [
  { id: "a", label: "Checkout v1", traffic: 34 },
  { id: "b", label: "Checkout v2", traffic: 33 },
  { id: "c", label: "Checkout v3", traffic: 33 },
];
const BASE = { name: "Checkout button copy", metricLabel: "Conversion rate", dates: "02–16 Nov" };
const noop = () => {};

// The preview plays one test through: values tick in, B pulls ahead and confidence climbs past 95%, then it
// concludes with B the winner. The first frame is static; only the changes after it move the bars.
type Frame = { a: string; b: string; confidence: number; note: string; done?: boolean };
const PLAY_FRAMES: Frame[] = [
  { a: "4.0%", b: "4.2%", confidence: 0.62, note: "62% sure B is better · needs 95%, about 9 days" },
  { a: "4.1%", b: "4.4%", confidence: 0.71, note: "71% sure B is better · needs 95%, about 7 days" },
  { a: "4.1%", b: "4.5%", confidence: 0.78, note: "78% sure B is better · needs 95%, about 5 days" },
  { a: "4.1%", b: "4.6%", confidence: 0.84, note: "84% sure B is better · needs 95%, about 4 days" },
  { a: "4.1%", b: "4.6%", confidence: 0.91, note: "91% sure B is better · needs 95%, about 2 days" },
  { a: "4.1%", b: "4.6%", confidence: 0.97, note: "97% sure B is better · past 95%, ready to ship", done: true },
];
const variantsFor = (frame: Frame): ExperimentVariant[] => [
  { id: "a", label: "Checkout v1", traffic: 50, value: frame.a },
  { id: "b", label: "Checkout v2", traffic: 50, value: frame.b, ...(frame.done ? { isWinner: true } : { isLeading: true }) },
];

export function ExperimentCardDoc() {
  const play = useDemoPlay(PLAY_FRAMES, 1400);
  const [stopped, setStopped] = useState(false);
  const frame = play.frame;
  return (
    <AgentDocFrame
      frame="sm"
      id="experimentcard"
      name="ExperimentCard"
      lede="An A/B or A/B/n experiment as a race: each variant's value, lift against the control and a bar, then confidence and one decision."
      summary="A test plays through: values tick, B pulls ahead, confidence passes 95% and it concludes with B the winner. Stop opens a kit AlertDialog. Replay runs it again; Variants shows every status."
      preview={
        <ExperimentCard
          key={play.run}
          {...BASE}
          status={stopped ? "stopped" : frame.done ? "concluded" : "running"}
          variants={variantsFor(frame)}
          confidence={frame.confidence}
          confidenceNote={stopped ? "Stopped early · results so far are kept" : frame.note}
          onView={noop}
          onStop={() => {
            play.stop();
            setStopped(true);
          }}
          onShip={noop}
        />
      }
      actions={[
        {
          label: "Replay",
          icon: "Play",
          onClick: () => {
            setStopped(false);
            play.replay();
          },
        },
      ]}
      usage="The first variant is the control: every other row reads its lift against it. value starts with the number, which sizes the bars (higher is longer) and gives the lift. Pass confidence (0 to 1) for the bar with its 95% mark, and say the target in confidenceNote. Status, Winner and Leading are words in a Badge; Ship winner is the one solid primary."
      code={`<ExperimentCard
  name="Checkout button copy"
  metricLabel="Conversion rate"
  status="running"
  dates="02–16 Nov"
  variants={variants} // the first one is the control
  confidence={0.84}
  confidenceNote="84% sure B is better · needs 95%, about 4 days"
  onStop={stop}
  onView={view}
/>`}
      variants={[
        {
          title: "Running",
          about: "B leads in brand, A runs in neutral ink; the lift stays neutral until the test concludes. Stop (ghost) and View.",
          code: `<ExperimentCard … status="running" confidence={0.84} onStop={stop} onView={view} />`,
          render: <ExperimentCard {...BASE} status="running" variants={RUNNING} confidence={0.84} confidenceNote="84% sure B is better · needs 95%, about 4 days" onStop={noop} onView={noop} />,
        },
        {
          title: "Concluded — winner",
          about: "The winning row sits on primary-subtle and says Winner; its lift turns success. Ship winner confirms with an AlertDialog.",
          code: `<ExperimentCard … status="concluded" variants={[…, { id: "b", …, isWinner: true }]} onShip={ship} onView={view} />`,
          render: <ExperimentCard {...BASE} status="concluded" variants={WON} confidence={0.97} confidenceNote="97% sure B is better · past 95%, ready to ship" onShip={noop} onView={noop} />,
        },
        {
          title: "Inconclusive",
          about: "Concluded with no winner: a warning badge, no brand bar, View and Extend 7 days.",
          code: `<ExperimentCard … status="concluded" variants={variants} onExtend={extend} onView={view} />`,
          render: <ExperimentCard {...BASE} status="concluded" variants={TIED} confidence={0.58} confidenceNote="58% sure B is better · no clear winner at 95%" onExtend={noop} onView={noop} />,
        },
        {
          title: "Stopped",
          about: "A neutral badge and View.",
          code: `<ExperimentCard … status="stopped" onView={view} />`,
          render: <ExperimentCard {...BASE} status="stopped" variants={STOPPED} dates="02–05 Nov" confidenceNote="Stopped early on 05 Nov by Priya · example" onView={noop} />,
        },
        {
          title: "Draft — A/B/n",
          about: "Three variants with no values yet, so no bars or lift; C takes the accent letter. Edit and Start.",
          code: `<ExperimentCard … status="draft" dates="Not started" onEdit={edit} onStart={start} />`,
          render: <ExperimentCard {...BASE} status="draft" variants={DRAFT} dates="Not started" onEdit={noop} onStart={noop} />,
        },
        {
          title: "Loading and error",
          about: "Skeletons while loading; a load error with Retry.",
          code: `<ExperimentCard … loading />
<ExperimentCard … error="Couldn't load results." onRetry={retry} />`,
          render: (
            <div className={agentDoc.stack}>
              <ExperimentCard {...BASE} status="running" variants={[]} loading />
              <ExperimentCard {...BASE} status="running" variants={[]} error="Couldn’t load results." onRetry={noop} />
            </div>
          ),
        },
      ]}
    />
  );
}
