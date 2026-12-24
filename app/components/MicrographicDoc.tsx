"use client";

import { useState } from "react";
import { Micrographic, type MicrographicProps, type MicrographicScene } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import styles from "./MicrographicDoc.module.css";

const SCENES: { scene: MicrographicScene; title: string; about: string }[] = [
  { scene: "dot-matrix", title: "Dot matrix", about: "Lit dots dim in turn, so a wave crosses the grid." },
  { scene: "token-spectrum", title: "Token spectrum", about: "The six chart colours and the brand colour, with moving bars and a sliding marker." },
  { scene: "request-flow", title: "Request flow", about: "Pulses run along three streamlines through a field." },
  { scene: "agent-orbits", title: "Agent orbits", about: "Ten agents around a hub. The tracked one circles with a trail." },
  { scene: "tool-latency", title: "Tool latency", about: "Stacked traces move in a wave around a marked P95 peak." },
  { scene: "reply-stream", title: "Reply stream", about: "A playhead moves across the bars of a reply." },
  { scene: "branch-merge", title: "Branch merge", about: "A branch draws, merges into main, and the build bar fills." },
  { scene: "release-stamp", title: "Release stamp", about: "A scan line crosses a barcode while the verified stamp turns." },
];

/** One compact tile, for the variants. */
function Tile(props: MicrographicProps) {
  return (
    <div className={styles.tile}>
      <Micrographic {...props} />
    </div>
  );
}

export function MicrographicDoc() {
  const [paused, setPaused] = useState(false);
  return (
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
        ...SCENES.map(({ scene, title, about }) => ({
          title,
          about,
          code: `<Micrographic scene="${scene}" />`,
          render: <Tile scene={scene} />,
        })),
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
      ]}
    />
  );
}
