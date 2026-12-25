import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_HEIGHT, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RunLanes.module.css";

const [LANES, STEPS] = [4, 12];
const [LEFT, STEP] = [36, 33];
const NOW = 0.88;
const LANE = SCENE_HEIGHT / LANES;
const random = seeded(54);

const lanes = times(LANES, (lane) => {
  const blocks: { start: number; end: number; d: string }[] = [];
  let start = Math.floor(random(lane * 20 + 600) * 3);
  for (let k = 1; start < STEPS; k++) {
    const length = Math.min(1 + Math.floor(random(lane * 20 + 600 + k) * 3), STEPS - start);
    const d = box(LEFT + start * STEP + 2.5, LANE * (lane + 0.5) - 12, length * STEP - 4, 24);
    blocks.push({ start, end: start + length, d });
    start += length + Math.floor(random(lane * 20 + 610 + k) * 3);
  }
  return blocks;
});

const now = NOW * STEPS;
const blocks = lanes.flat();
const open = blocks.filter(({ start, end }) => start < now && end > now);
const paths = (list: typeof blocks) => list.map(({ d }) => d).join("");
const done = paths(blocks.filter(({ end }) => end <= now));
const planned = paths(blocks.filter(({ start }) => start >= now));

const grid = times(STEPS + 1, (i) => `M${fix(Math.min(SCENE_WIDTH - 0.5, LEFT + i * STEP + 0.5))} 0V${SCENE_HEIGHT}`).join("");
const rows = times(LANES, (lane) => `M${LEFT} ${LANE * (lane + 0.5)}H${SCENE_WIDTH}`).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={grid} className={paint.faintLine} />
      <path d={rows} className={paint.strongLine} />
      <path d={paths(open) + planned} className={paint.groundFill} />
      <path d={done} className={paint.inkFill} />
      <path d={planned} className={`${paint.inkLine} ${paint.medium}`} />
      <path d={paths(open.slice(1))} className={`${paint.inkFill} ${paint.medium}`} />
      <path d={paths(open.slice(0, 1))} className={`${paint.accentFill} ${styles.active}`} />
      <g
        className={styles.now}
        style={{ "--travel": `${SCENE_WIDTH - LEFT - 1}px`, "--rest": NOW } as CSSProperties}
      >
        <path d={box(LEFT, 0, SCENE_WIDTH, SCENE_HEIGHT)} className={`${paint.groundFill} ${styles.veil}`} />
        <path d={`M${LEFT} 0V${SCENE_HEIGHT}`} className={paint.accentLine} strokeWidth={2} />
      </g>
      {lanes.map((_, lane) => (
        <text key={lane} x={0} y={LANE * (lane + 0.5) + 6} className={`${paint.note} ${paint.large}`}>{`L${lane + 1}`}</text>
      ))}
    </g>
  );
}

export const runLanes: SceneDefinition = {
  code: "10.LNS",
  title: "Run lanes",
  metaStart: "Invoice sync",
  metaEnd: `${STEPS} steps`,
  Drawing,
};
