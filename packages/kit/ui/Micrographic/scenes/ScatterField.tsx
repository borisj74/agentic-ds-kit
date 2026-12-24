import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, fix, polar, SCENE_WIDTH, seeded, TAU, times, type Point } from "./geometry";
import paint from "./paint.module.css";
import styles from "./ScatterField.module.css";

const [LOOSE, CLUSTER] = [50, 22];
/** Loose dots that drift together. */
const GROUPS = 4;
const FLOOR = 319.5;
const random = seeded(51);

const turn = TAU * (0.04 + random(500));
const centre: Point = [fix(228 + 108 * Math.cos(turn)), fix(156 + 68 * Math.sin(turn))];

const loose = times(200, (i): Point => [40 + random(i * 2 + 1001) * 380, 12 + random(i * 2 + 1002) * 288])
  .filter(([x, y]) => Math.hypot(x - centre[0], y - centre[1]) >= 72)
  .slice(0, LOOSE);
const groups = times(GROUPS, (group) =>
  loose.filter((_, i) => i % GROUPS === group).map(([x, y]) => disc(x, y, 3)).join(""),
);
const cluster = times(CLUSTER, (i) => {
  const [x, y] = polar(Math.sqrt(random(i * 2 + 302)) * 44, random(i * 2 + 301) * TAU);
  return disc(x, y, 4);
}).join("");
const axes =
  `M16.5 0V${FLOOR}H${SCENE_WIDTH}` +
  times(17, (i) => `M${fix(Math.min(SCENE_WIDTH - 0.5, 16.5 + i * 26))} ${FLOOR}v${i % 4 ? 4 : 8}`).join("") +
  times(13, (i) => `M16.5 ${fix(FLOOR - i * 26.5)}h${i % 4 ? -4 : -8}`).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={axes} className={paint.strongLine} />
      {groups.map((d, i) => (
        <path key={i} d={d} className={`${paint.inkFill} ${styles.loose}`} style={{ "--turn": i / GROUPS } as CSSProperties} />
      ))}
      <g transform={`translate(${centre[0]} ${centre[1]})`}>
        <path d={disc(0, 0, 56)} className={paint.strongLine} />
        <path d={disc(0, 0, 56)} className={`${paint.accentLine} ${styles.ring}`} strokeWidth={2} />
        <path d={cluster} className={`${paint.accentFill} ${styles.cluster}`} />
      </g>
    </g>
  );
}

export const scatterField: SceneDefinition = {
  code: "08.SCT",
  title: "Scatter field",
  metaStart: "X cost per run",
  metaEnd: "Y latency",
  Drawing,
};
