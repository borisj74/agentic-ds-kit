import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, fix, polyline, SCENE_HEIGHT, SCENE_WIDTH, seeded, TAU, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RunScope.module.css";

const PAST = 6;
const END = 424;
const STEP = 8;
const random = seeded(53);

/** Height of run j at x, 0 to 1 across: a slow swing with a faster one on top. */
function height(x: number, j: number): number {
  const slow = Math.sin(TAU * (x * (0.8 + random(j * 5 + 1) * 0.8) + random(j * 5 + 2)));
  const fast = Math.sin(TAU * (x * (2 + random(j * 5 + 3) * 1.4) + random(j * 5 + 4) + 1.6));
  return SCENE_HEIGHT / 2 - 8 + 136 * (0.6 * slow + 0.35 * fast);
}

const run = (j: number) => polyline(times(END / STEP + 1, (i) => [i * STEP, height((i * STEP) / END, j)]));
const latest = run(0);
const past = times(PAST, (i) => run(i + 1));
const axis =
  `M0 ${SCENE_HEIGHT - 0.5}H${SCENE_WIDTH}` +
  times(25, (i) => `M${fix(Math.min(SCENE_WIDTH - 0.5, i * 18 + 0.5))} ${SCENE_HEIGHT}v${i % 6 ? -4 : -8}`).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={axis} className={paint.strongLine} />
      {past.map((d, i) => (
        <g key={i} className={styles.past} style={{ "--turn": fix((i * 0.7) % 2) } as CSSProperties}>
          <path d={d} className={`${paint.inkLine} ${paint.light}`} />
        </g>
      ))}
      <path d={latest} pathLength={1} className={`${paint.accentLine} ${styles.latest}`} strokeWidth={2} strokeLinejoin="round" />
      <g transform={`translate(${END} ${fix(height(1, 0))})`}>
        <path d={disc(0, 0, 6)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 6)} className={`${paint.accentFill} ${styles.end}`} />
      </g>
    </g>
  );
}

export const runScope: SceneDefinition = {
  code: "03.RUN",
  title: "Run scope",
  metaStart: "P95 1.8 s",
  metaEnd: "Last 24 h",
  Drawing,
};
