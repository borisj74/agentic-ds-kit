import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, disc, fix, SCENE_WIDTH, seeded, TAU, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./ReplyStream.module.css";

const TICKS = 66;
const PITCH = SCENE_WIDTH / TICKS;
const BAR = PITCH * 0.56;
const MIDDLE = 164;
const EDGE = 6;
const random = seeded(59);

const heights = times(TICKS, (i) => {
  const swell = 0.5 + 0.5 * Math.sin(TAU * ((i / TICKS) * (1.5 + 2 * random(3600)) + random(3601)));
  return 12 + 188 * (0.2 + 0.8 * swell) * (0.25 + 0.75 * random(i + 3610));
});

const tokens = heights.reduce((sum, height) => sum + Math.round(height / 8), 0);
const bars = heights.map((height, i) => box(i * PITCH + (PITCH - BAR) / 2, MIDDLE - height / 2, BAR, height)).join("");
const axis =
  `M0 296.5H${SCENE_WIDTH}` + times(25, (i) => `M${fix(Math.min(SCENE_WIDTH - 0.5, i * 18 + 0.5))} 296.5v${i % 6 ? 4 : 8}`).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={bars} className={paint.inkFill} />
      <path d={axis} className={paint.strongLine} />
      <g
        className={styles.playhead}
        style={{ "--travel": `${SCENE_WIDTH - 2 * EDGE}px`, "--rest": 0.8 } as CSSProperties}
      >
        <path d={box(EDGE, 48, SCENE_WIDTH, 232)} className={`${paint.groundFill} ${styles.veil}`} />
        <path d={`M${EDGE} 32V296`} className={paint.accentLine} strokeWidth={2} />
        <path d={disc(EDGE, 32, 5)} className={paint.accentFill} />
      </g>
      <text x={0} y={12} className={paint.label}>support reply</text>
      <text x={0} y={324} className={paint.note}>tick 0</text>
      <text x={SCENE_WIDTH} y={324} textAnchor="end" className={paint.note}>{`tick ${TICKS}`}</text>
    </g>
  );
}

export const replyStream: SceneDefinition = {
  code: "34.WAV",
  title: "Reply stream",
  metaStart: `${tokens} tokens // ${TICKS} ticks`,
  metaEnd: "Streaming",
  Drawing,
};
