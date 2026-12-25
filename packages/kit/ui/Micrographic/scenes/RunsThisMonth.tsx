import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, disc, fix, polyline, SCENE_WIDTH, seeded, times, type Point } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RunsThisMonth.module.css";

const TOTAL = "2,509";
const [CELL, ROW] = [96, 72];
/** Left edge of each digit; the comma sits in the first gap. */
const CELLS = [0, 128, 232, 336];
/** Counts the last digit rolls through before it lands. */
const ROLL = 3;
const POINTS = 22;
const [CHART_LEFT, CHART_RIGHT, FLOOR] = [4, 424, 335.5];
const random = seeded(22);

const digits = [...TOTAL.replace(",", "")].map(Number);
const wheels = CELLS.map((x, i) => {
  const rolls = i === CELLS.length - 1;
  const above = rolls ? ROLL + 1 : 1;
  return {
    x,
    rolls,
    faces: times(above + 2, (j) => ({ digit: (digits[i] + 10 - above + j) % 10, y: ROW * (j - above + 1.5) + 23 })),
  };
});

const trend = times(POINTS, (i): Point => {
  const t = i / (POINTS - 1);
  return [CHART_LEFT + (CHART_RIGHT - CHART_LEFT) * t, 316 - 68 * t ** 0.7 + (random(i) - 0.5) * 16];
});
const [endX, endY] = trend[POINTS - 1];

function Drawing() {
  return (
    <g className={styles.scene} style={{ "--roll": `${ROLL * ROW}px` } as CSSProperties}>
      {wheels.map(({ x, rolls, faces }) => (
        <g key={x}>
          <svg x={x} width={CELL} height={ROW * 3} overflow="hidden">
            <g className={rolls ? styles.wheel : undefined}>
              {faces.map(({ digit, y }) => (
                <g key={y} transform={`translate(${CELL / 2} ${y}) scale(2)`}>
                  <text textAnchor="middle" className={`${paint.figure} ${rolls ? styles.last : ""}`}>{digit}</text>
                </g>
              ))}
            </g>
          </svg>
          <path d={box(x, 0, CELL, ROW) + box(x, ROW * 2, CELL, ROW)} className={`${paint.groundFill} ${styles.veil}`} />
          <path d={box(x + 0.5, 0.5, CELL - 1, ROW * 3 - 1) + `M${x} ${ROW}h${CELL}m0 ${ROW}h${-CELL}`} className={paint.strongLine} />
        </g>
      ))}
      <g transform={`translate(112 ${ROW * 1.5 + 23}) scale(2)`}>
        <text textAnchor="middle" className={paint.figure}>,</text>
      </g>
      <path d={`M0 ${FLOOR}H${SCENE_WIDTH}`} className={paint.strongLine} />
      <path d={polyline(trend)} pathLength={1} className={`${paint.inkLine} ${styles.trend}`} strokeWidth={2} strokeLinejoin="round" />
      <g transform={`translate(${fix(endX)} ${fix(endY)})`}>
        <path d={disc(0, 0, 5)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 5)} className={`${paint.accentFill} ${styles.end}`} />
      </g>
    </g>
  );
}

export const runsThisMonth: SceneDefinition = {
  code: "21.MET",
  title: "Runs this month",
  metaStart: "All agents",
  metaEnd: "Goal 8,000",
  Drawing,
};
