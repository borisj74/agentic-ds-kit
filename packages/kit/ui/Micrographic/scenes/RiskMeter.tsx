import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { arc, disc, fix, polar, ray, SCENE_WIDTH, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RiskMeter.module.css";

const SCORE = 54;
/** Scores where medium and high risk begin. */
const [MEDIUM, HIGH] = [37, 71];
const RADIUS = 160;
const TICKS = 20;

/** The gauge runs from left to right over the top half. */
const angle = (score: number) => Math.PI * (1 + score / 100);
const scale = times(TICKS + 1, (i) => ray(180, i % 5 ? 184 : 188, angle(i * (100 / TICKS)))).join("");
const limits = [MEDIUM, HIGH].map((score) => {
  const [x, y] = polar(208, angle(score));
  return { score, x: fix(x), y: fix(y + 6) };
});

function Drawing() {
  return (
    <g
      className={styles.scene}
      transform={`translate(${SCENE_WIDTH / 2} 228)`}
      style={{ "--score": `${fix(SCORE * 1.8)}deg` } as CSSProperties}
    >
      <path d={arc(RADIUS, angle(0), angle(MEDIUM))} className={`${paint.inkLine} ${paint.soft}`} strokeWidth={24} />
      <path d={arc(RADIUS, angle(HIGH), angle(100))} className={`${paint.inkLine} ${paint.light}`} strokeWidth={24} />
      <path d={arc(RADIUS, angle(MEDIUM), angle(HIGH))} className={`${paint.accentLine} ${styles.band}`} strokeWidth={24} />
      <path d={scale} className={paint.strongLine} />
      {limits.map(({ score, x, y }) => (
        <g key={score}>
          <path d={ray(140, 192, angle(score))} className={paint.inkLine} strokeWidth={2} />
          <text x={x} y={y} textAnchor="middle" className={`${paint.label} ${paint.large}`}>{score}</text>
        </g>
      ))}
      <text x={-RADIUS} y={26} textAnchor="middle" className={`${paint.note} ${paint.large}`}>low</text>
      <text x={RADIUS} y={26} textAnchor="middle" className={`${paint.note} ${paint.large}`}>high</text>
      <g className={styles.needle}>
        <path d="M-8 0H-120" className={paint.inkLine} strokeWidth={3} />
      </g>
      <path d={disc(0, 0, 7)} className={`${paint.groundFill} ${paint.inkLine}`} strokeWidth={4} />
      <text y={60} textAnchor="middle" className={paint.figure}>{SCORE}</text>
      <text y={88} textAnchor="middle" className={`${paint.note} ${paint.large}`}>medium risk</text>
    </g>
  );
}

export const riskMeter: SceneDefinition = {
  code: "29.RSK",
  title: "Refund $740",
  metaStart: "Needs review",
  metaEnd: `Score ${SCORE}`,
  Drawing,
};
