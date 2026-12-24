"use client";

import { useState } from "react";
import { Micrographic, type MicrographicProps, type MicrographicScene } from "agentic-ds-kit";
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

/** Light and dark swap sides on each row of four. */
const toneAt = (index: number) => ((Math.floor(index / 4) + index) % 2 ? "dark" : "auto");

function Gallery({ paused, checkered }: { paused?: boolean; checkered?: boolean }) {
  return (
    <div className={styles.gallery}>
      <div className={`layout-split--quarters ${styles.tiles}`}>
        {SCENES.map((scene, index) => (
          <Micrographic key={scene} scene={scene} tone={checkered ? toneAt(index) : "auto"} paused={paused} />
        ))}
      </div>
    </div>
  );
}

/** One tile at the same size as in the grids. */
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
      summary="All eight scenes, alternating light and dark. On a dark page both tones are dark."
      preview={<Gallery paused={paused} checkered />}
      actions={[{ label: paused ? "Play" : "Pause", onClick: () => setPaused((value) => !value) }]}
      usage="Pick a scene; it brings its own drawing, code and sample copy. Override the title and footer text to fit the page. The drawing is decorative and hidden from screen readers, so say what matters in the page text. The tile fills its container and stays square."
      code={`<Micrographic scene="dot-matrix" />
<Micrographic scene="token-spectrum" tone="dark" />`}
      frame="full"
      variants={[
        {
          title: "All 8 scenes",
          about: "Every scene with its own code and sample copy, in the default tone.",
          code: SCENES.map((scene) => `<Micrographic scene="${scene}" />`).join("\n"),
          render: <Gallery />,
        },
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
  title="Support replies"
  live="Live"
  metaStart="Refund questions"
  metaEnd="Today"
/>`,
          render: (
            <Tile
              scene="reply-stream"
              title="Support replies"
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
