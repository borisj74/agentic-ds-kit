import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { arc, fix, polar, ray, SCENE_HEIGHT, SCENE_WIDTH, seeded, shares, TAU } from "./geometry";
import paint from "./paint.module.css";
import styles from "./DonutSplit.module.css";

const RADIUS = 120;
const START = TAU * (0.1 - 0.25);
const GAP = 0.012;
const SHADES = ["", paint.medium, paint.soft, paint.deep, paint.light, paint.deep];

const parts = shares(SHADES.length, seeded(40));
const largest = parts.indexOf(Math.max(...parts));
const slices = parts.map((part, i) => {
  const from = START + TAU * parts.slice(0, i).reduce((sum, other) => sum + other, 0);
  const to = from + part * TAU;
  const [x, y] = polar(i === largest ? 16 : 10, (from + to) / 2);
  return { from, d: arc(RADIUS, from + GAP, to - GAP), x: `${fix(x)}px`, y: `${fix(y)}px` };
});

function Drawing() {
  return (
    <g className={styles.scene} transform={`translate(${SCENE_WIDTH / 2} ${SCENE_HEIGHT / 2})`}>
      {slices.map(({ d, x, y }, i) => (
        <g
          key={i}
          className={styles.slice}
          style={{ "--x": x, "--y": y, "--turn": fix((i / slices.length) * 10) / 10 } as CSSProperties}
        >
          <path d={d} className={i === largest ? paint.accentLine : `${paint.inkLine} ${SHADES[i]}`} strokeWidth={56} />
        </g>
      ))}
      <path d={slices.map(({ from }) => ray(156, 164, from)).join("")} className={paint.inkLine} />
      <text y={4} textAnchor="middle" className={paint.figure}>{`${Math.round(parts[largest] * 100)}%`}</text>
      <text y={30} textAnchor="middle" className={`${paint.note} ${paint.large}`}>largest share</text>
    </g>
  );
}

export const donutSplit: SceneDefinition = {
  code: "09.SPL",
  title: "Donut split",
  metaStart: "Spend by model",
  metaEnd: "This month",
  Drawing,
};
