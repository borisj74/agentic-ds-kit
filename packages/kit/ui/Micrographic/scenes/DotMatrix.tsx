import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, SCENE_HEIGHT, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./DotMatrix.module.css";

const SIDE = 15;
const GROUPS = 5;
const CELL = SCENE_HEIGHT / SIDE;
const LEFT = (SCENE_WIDTH - SCENE_HEIGHT) / 2;
const random = seeded(57);

const rest: string[] = [];
const lit = times(GROUPS, () => "");
const accent = times(GROUPS, () => "");

times(SIDE * SIDE, (i) => {
  const dot = disc(LEFT + ((i % SIDE) + 0.5) * CELL, (Math.floor(i / SIDE) + 0.5) * CELL, 5.5);
  const value = (random(i) + 0.4) % 1;
  rest.push(dot);
  if (value > 0.95) accent[i % GROUPS] += dot;
  else if (value > 0.7) lit[i % GROUPS] += dot;
});

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={rest.join("")} className={`${paint.inkFill} ${paint.soft}`} />
      {lit.map((d, i) => (
        <g key={i} className={styles.group} style={{ "--turn": i / GROUPS } as CSSProperties}>
          <path d={d} className={paint.inkFill} />
          <path d={accent[i]} className={paint.accentFill} />
        </g>
      ))}
    </g>
  );
}

export const dotMatrix: SceneDefinition = {
  code: "05.DOT",
  title: "Dot matrix",
  metaStart: "Signal 0.72",
  metaEnd: "Frame 12",
  Drawing,
};
