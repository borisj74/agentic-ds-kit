"use client";

import { useState } from "react";
import { Micrographic, SegmentedControl, type MicrographicProps, type MicrographicScene } from "agentic-ds-kit";
import { AgentDocFrame, type AgentVariantDoc } from "./AgentDocFrame";
import { useDocView } from "./DocView";
import styles from "./MicrographicDoc.module.css";

type Category = "agents" | "usage" | "tools" | "output";
type Filter = Category | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "agents", label: "Agents" },
  { value: "usage", label: "Usage" },
  { value: "tools", label: "Tools" },
  { value: "output", label: "Output" },
];

const SCENES: { scene: MicrographicScene; category: Category; title: string; about: string }[] = [
  { scene: "dot-matrix", category: "output", title: "Dot matrix", about: "Lit dots dim in turn, so a wave crosses the grid." },
  { scene: "token-spectrum", category: "usage", title: "Token spectrum", about: "The six chart colours and the brand colour, with moving bars and a sliding marker." },
  { scene: "request-flow", category: "agents", title: "Request flow", about: "Pulses run along three streamlines through a field." },
  { scene: "agent-orbits", category: "agents", title: "Agent orbits", about: "Ten agents around a hub. The tracked one circles with a trail." },
  { scene: "tool-latency", category: "tools", title: "Tool latency", about: "Stacked traces move in a wave around a marked P95 peak." },
  { scene: "reply-stream", category: "output", title: "Reply stream", about: "A playhead moves across the bars of a reply." },
  { scene: "branch-merge", category: "output", title: "Branch merge", about: "A branch draws, merges into main, and the build bar fills." },
  { scene: "release-stamp", category: "output", title: "Release stamp", about: "A scan line crosses a barcode while the verified stamp turns." },
  { scene: "context-ring", category: "usage", title: "Context ring", about: "A marker circles the ring, and each part of the context dims as it passes." },
  { scene: "token-heatmap", category: "usage", title: "Token heatmap", about: "Cells shaded by tokens per call. A wave crosses them while the three peaks pulse." },
  { scene: "run-scope", category: "agents", title: "Run scope", about: "The latest run draws across six past runs and ends on a dot." },
  { scene: "agent-tree", category: "agents", title: "Agent tree", about: "A signal runs from the orchestrator to the one agent still running." },
  { scene: "cost-gauge", category: "usage", title: "Cost gauge", about: "A half ring fills to what was spent, short of the cap." },
  { scene: "bar-rank", category: "tools", title: "Bar rank", about: "Five tools by number of calls. The bars grow from the bottom row up." },
  { scene: "scatter-field", category: "tools", title: "Scatter field", about: "Loose dots drift around one marked cluster." },
  { scene: "donut-split", category: "usage", title: "Donut split", about: "Six slices lift out in turn, the largest one furthest." },
  { scene: "run-lanes", category: "agents", title: "Run lanes", about: "A now line crosses twelve steps in four lanes." },
  { scene: "tool-trace", category: "tools", title: "Tool trace", about: "Six tool calls grow in order along a time axis. The tracked one pulses." },
  { scene: "run-log", category: "tools", title: "Run log", about: "Finished commands with their exit codes. The last one types itself out." },
  { scene: "eval-grid", category: "output", title: "Eval grid", about: "The same 64 cases for two versions. A wave crosses the candidate while its new failures pulse." },
  { scene: "diff-strip", category: "output", title: "Diff strip", about: "Added lines write themselves in between unchanged and removed ones." },
  { scene: "checkpoints", category: "agents", title: "Checkpoints", about: "A second attempt draws out of the third checkpoint and replaces the first." },
  { scene: "variant-race", category: "output", title: "Variant race", about: "A control and four variants race. Only the leader reaches the finish line." },
  { scene: "runs-and-cost", category: "usage", title: "Runs and cost", about: "A wave runs through fourteen weekly bars while the cost line draws over them." },
  { scene: "daily-usage", category: "usage", title: "Daily usage", about: "Days rise in turn. The ones over the limit pulse." },
  { scene: "step-chain", category: "agents", title: "Step chain", about: "The current step pulses and its link to the next one fills." },
  { scene: "index-rings", category: "tools", title: "Index rings", about: "Nine sources by share indexed. The one in progress keeps filling." },
  { scene: "runs-this-month", category: "usage", title: "Runs this month", about: "The last digit rolls up to the total while the trend line draws below." },
  { scene: "invoice-sync", category: "tools", title: "Invoice sync", about: "The time now moves round the dial to the next of nine runs, which then pulses." },
  { scene: "nightly-backup", category: "tools", title: "Nightly backup", about: "The nights so far fill in order up to today. Two failed runs are crossed out." },
  { scene: "support-queue", category: "agents", title: "Support queue", about: "One card crosses from review to done on a four column board." },
  { scene: "decision-tree", category: "agents", title: "Decision tree", about: "The choice runs to one of four options, then to its outcome." },
  { scene: "cited-answer", category: "output", title: "Cited answer", about: "The cited words light up and a line runs down to their source." },
  { scene: "agent-fleet", category: "agents", title: "Agent fleet", about: "Twelve agents. The five running ones light up in turn." },
  { scene: "verify-otp", category: "tools", title: "Verify one-time code", about: "Three digits land, the next slot blinks, and the time left runs down." },
  { scene: "risk-meter", category: "output", title: "Risk meter", about: "The needle swings up and settles in the medium band." },
];

/** One compact tile, for the variants. */
function Tile(props: MicrographicProps) {
  return (
    <div className={styles.tile}>
      <Micrographic {...props} />
    </div>
  );
}

/** Props other than scene, shown with every scene. */
const EXAMPLES: AgentVariantDoc[] = [
  {
    title: "Auto tone",
    about: "The default. It follows the page theme.",
    code: `<Micrographic scene="agent-orbits" />`,
    render: <Tile scene="agent-orbits" />,
  },
  {
    title: "Dark tone",
    about: "Dark on any page. Alternate it with auto across a grid.",
    code: `<Micrographic scene="tool-latency" tone="dark" />`,
    render: <Tile scene="tool-latency" tone="dark" />,
  },
  {
    title: "Own copy",
    about: "title, metaStart, metaEnd and live replace the sample copy. The code stays with the scene.",
    code: `<Micrographic
  scene="reply-stream"
  title="Replies"
  live="Live"
  metaStart="Refund questions"
  metaEnd="Today"
/>`,
    render: (
      <Tile
        scene="reply-stream"
        title="Replies"
        live="Live"
        metaStart="Refund questions"
        metaEnd="Today"
      />
    ),
  },
  {
    title: "Paused",
    about: "paused holds the drawing still. Wire it to a control where tiles sit beside text to read. Under reduced motion every scene is still anyway.",
    code: `<Micrographic scene="release-stamp" paused />`,
    render: <Tile scene="release-stamp" paused />,
  },
];

export function MicrographicDoc() {
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const view = useDocView();
  const scenes = SCENES.filter(({ category }) => filter === "all" || category === filter);
  return (
    <>
      {view === "variants" ? (
        <div className={styles.filter}>
          <SegmentedControl
            ariaLabel="Filter scenes"
            size="sm"
            value={filter}
            onChange={(value) => setFilter(value as Filter)}
            items={FILTERS}
          />
        </div>
      ) : null}
      <AgentDocFrame
        id="micrographic"
        name="Micrographic"
        lede="A square technical tile for landing and docs pages: a code and title, one looping line drawing, and two footer notes."
        summary="One scene in the dark tone, with a live badge. Every scene is under Variants."
        preview={
          <div className={styles.preview}>
            <Micrographic scene="token-spectrum" tone="dark" live="Live" paused={paused} />
          </div>
        }
        actions={[{ label: paused ? "Play" : "Pause", onClick: () => setPaused((value) => !value) }]}
        usage="Pick a scene; it brings its own drawing, code and sample copy. Override the title and footer text to fit the page. The drawing is decorative and hidden from screen readers, so say what matters in the page text. The tile fills its container and stays square."
        code={`<Micrographic scene="token-spectrum" tone="dark" live="Live" />`}
        frame="full"
        variants={[
          ...scenes.map(({ scene, title, about }) => ({
            title,
            about,
            code: `<Micrographic scene="${scene}" />`,
            render: <Tile scene={scene} />,
          })),
          ...(filter === "all" ? EXAMPLES : []),
        ]}
      />
    </>
  );
}
