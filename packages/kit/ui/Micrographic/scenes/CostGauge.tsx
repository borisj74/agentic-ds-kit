import type { SceneDefinition } from "./scene.types";
import { arc, fix, polar, ray, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./CostGauge.module.css";

const [SPENT, BUDGET] = [6.2, 10];
const RADIUS = 164;
const TICKS = 16;

/** The gauge runs from left to right along the bottom half. */
const angle = (share: number) => Math.PI * (1 - share);
const cap = angle(0.68 + 0.24 * seeded(64)(3));
const [capX, capY] = polar(120, cap);
const scale = times(TICKS + 1, (i) => ray(184, i % 4 ? 192 : 196, angle(i / TICKS))).join("");

function Drawing() {
  return (
    <g className={styles.scene} transform={`translate(${SCENE_WIDTH / 2} 68)`}>
      <path d={arc(RADIUS, 0, Math.PI)} className={`${paint.inkLine} ${paint.faint}`} strokeWidth={24} />
      <path
        d={arc(RADIUS, angle(SPENT / BUDGET), Math.PI)}
        pathLength={1}
        className={`${paint.accentLine} ${styles.spent}`}
        strokeWidth={24}
      />
      <path d={scale} className={paint.strongLine} />
      <g className={styles.cap}>
        <path d={ray(140, 200, cap)} className={paint.inkLine} strokeWidth={2} />
        <text x={fix(capX)} y={fix(capY + 6)} textAnchor="middle" className={`${paint.label} ${paint.large}`}>cap</text>
      </g>
      <text y={28} textAnchor="middle" className={paint.figure}>{`${Math.round((SPENT / BUDGET) * 100)}%`}</text>
      <text y={54} textAnchor="middle" className={`${paint.note} ${paint.large}`}>of budget</text>
    </g>
  );
}

export const costGauge: SceneDefinition = {
  code: "06.CST",
  title: "Cost gauge",
  metaStart: `Spent $${SPENT.toFixed(2)}`,
  metaEnd: `Budget $${BUDGET.toFixed(2)}`,
  Drawing,
};
