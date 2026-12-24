"use client";

import { useState } from "react";
import { Micrographic, type MicrographicScene } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import styles from "./MicrographicDoc.module.css";

const SCENES: MicrographicScene[] = [
  "dot-matrix",
  "token-spectrum",
  "request-flow",
  "agent-orbits",
  "tool-latency",
  "reply-stream",
  "branch-merge",
  "release-stamp",
];

/** Two columns, with light and dark swapping sides on each row. */
const toneAt = (index: number) => ((Math.floor(index / 2) + index) % 2 ? "dark" : "auto");

function Gallery({ paused }: { paused: boolean }) {
  return (
    <div className={styles.gallery}>
      <div className="layout-split">
        {SCENES.map((scene, index) => (
          <Micrographic key={scene} scene={scene} tone={toneAt(index)} live="Live" paused={paused} />
        ))}
      </div>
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
      summary="All eight scenes, alternating light and dark. Point at a tile to hold it still. On a dark page both tones are dark."
      preview={<Gallery paused={paused} />}
      actions={[{ label: paused ? "Play" : "Pause", onClick: () => setPaused((value) => !value) }]}
      usage="Pick a scene; it brings its own drawing, code and sample copy. Override the title and footer text to fit the page. The drawing is decorative and hidden from screen readers, so say what matters in the page text. The tile fills its container and stays square."
      code={`<Micrographic scene="dot-matrix" live="Live" />
<Micrographic scene="token-spectrum" tone="dark" live="Live" />`}
      frame="full"
      variants={[
        {
          title: "Auto tone",
          about: "The default. It follows the page theme.",
          code: `<Micrographic scene="agent-orbits" />`,
          render: <Micrographic scene="agent-orbits" />,
        },
        {
          title: "Dark tone",
          about: "Dark on any page. Alternate it with auto across a grid.",
          code: `<Micrographic scene="tool-latency" tone="dark" />`,
          render: <Micrographic scene="tool-latency" tone="dark" />,
        },
        {
          title: "Own copy",
          about: "title, metaStart, metaEnd and live replace the sample copy. The code stays with the scene.",
          code: `<Micrographic
  scene="reply-stream"
  title="Support replies"
  live="Streaming"
  metaStart="Refund questions"
  metaEnd="Today"
/>`,
          render: (
            <Micrographic
              scene="reply-stream"
              title="Support replies"
              live="Streaming"
              metaStart="Refund questions"
              metaEnd="Today"
            />
          ),
        },
        {
          title: "Paused",
          about: "paused holds the drawing still. Wire it to a control where tiles sit beside text to read. Under reduced motion every scene is still anyway.",
          code: `<Micrographic scene="release-stamp" paused />`,
          render: <Micrographic scene="release-stamp" paused />,
        },
      ]}
    />
  );
}
