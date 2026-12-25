import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import type { Point } from "./geometry";
import { box, disc, fix, polyline, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RunsAndCost.module.css";

const WEEKS = 14;
const SLOT = SCENE_WIDTH / WEEKS;
const FLOOR = 304;
const random = seeded(75);

const runs = times(WEEKS, (i) => (0.2 + 0.65 * random(i + 1900)) * 272);
/** Cost drifts a little each week. */
const cost: Point[] = [];
times(WEEKS, (i) => (random(i + 1950) - 0.5) * 0.24).reduce((drift, step, i) => {
  const next = Math.max(-0.16, Math.min(0.16, drift + step));
  cost.push([fix((i + 0.5) * SLOT), fix(FLOOR - 288 * (0.556 + next))]);
  return next;
}, 0);
const [endX, endY] = cost[WEEKS - 1];

const grid = times(4, (i) => `M0 ${FLOOR - (i + 1) * 72 + 0.5}H${SCENE_WIDTH}`).join("");
const line = polyline(cost);
const points = cost.slice(0, -1).map(([x, y]) => disc(x, y, 4)).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={grid} className={paint.faintLine} />
      {runs.map((height, i) => (
        <g key={i}>
          <g transform={`translate(${fix(i * SLOT)} ${FLOOR})`} style={{ "--turn": i } as CSSProperties}>
            <path d={box(SLOT * 0.15, -height, SLOT * 0.7, height)} className={`${paint.inkFill} ${paint.light} ${styles.bar}`} />
          </g>
          <text x={fix((i + 0.5) * SLOT)} y={FLOOR + 24} textAnchor="middle" className={`${paint.note} ${paint.large}`}>{i + 1}</text>
        </g>
      ))}
      <path d={`M0 ${FLOOR + 0.5}H${SCENE_WIDTH}`} className={paint.strongLine} />
      <path d={line} className={`${paint.accentLine} ${paint.medium}`} strokeWidth={2} />
      <path d={points} className={paint.accentFill} />
      <path d={line} pathLength={1} className={`${paint.accentLine} ${styles.line}`} strokeWidth={4} />
      <g transform={`translate(${endX} ${endY})`}>
        <path d={disc(0, 0, 7)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 7)} className={paint.accentFill} />
      </g>
    </g>
  );
}

export const runsAndCost: SceneDefinition = {
  code: "17.CMB",
  title: "Runs and cost",
  metaStart: "Runs vs cost",
  metaEnd: `${WEEKS} weeks`,
  Drawing,
};
