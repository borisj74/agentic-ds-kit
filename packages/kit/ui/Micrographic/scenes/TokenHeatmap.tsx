import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_HEIGHT, SCENE_WIDTH, seeded, TAU, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./TokenHeatmap.module.css";

const [COLUMNS, ROWS] = [15, 12];
const [CELL_WIDTH, CELL_HEIGHT] = [SCENE_WIDTH / COLUMNS, SCENE_HEIGHT / ROWS];
const PEAKS = 3;
/** Diagonals that dim together. */
const GROUPS = 6;
const SHADES = [paint.faint, paint.soft, paint.light, paint.deep, ""];
const random = seeded(21);

const cells = times(COLUMNS * ROWS, (i) => {
  const [column, row] = [Math.floor(i / ROWS), i % ROWS];
  const wave =
    Math.sin(TAU * (column / 11 + 0.41) + row * 0.35 + random(900) * TAU) * Math.cos(row * 0.42 + random(901) * 3);
  return {
    value: 0.45 + 0.35 * wave + 0.4 * (random(i) - 0.5),
    group: (column + row) % GROUPS,
    d: box(column * CELL_WIDTH + 1, row * CELL_HEIGHT + 1, CELL_WIDTH - 2, CELL_HEIGHT - 2),
  };
});

const peaks = [...cells].sort((a, b) => b.value - a.value).slice(0, PEAKS);
const shade = (value: number) => Math.max(0, Math.min(SHADES.length - 1, Math.floor(value * SHADES.length)));
const groups = times(GROUPS, (group) =>
  SHADES.map((_, step) =>
    cells
      .filter((cell) => cell.group === group && shade(cell.value) === step && !peaks.includes(cell))
      .map(({ d }) => d)
      .join(""),
  ),
);

function Drawing() {
  return (
    <g className={styles.scene}>
      {groups.map((steps, group) => (
        <g key={group} className={styles.group} style={{ "--turn": fix((group / GROUPS) * 10) / 10 } as CSSProperties}>
          {steps.map((d, step) => (d ? <path key={step} d={d} className={`${paint.inkFill} ${SHADES[step]}`} /> : null))}
        </g>
      ))}
      <path d={peaks.map(({ d }) => d).join("")} className={`${paint.accentFill} ${styles.peak}`} />
    </g>
  );
}

export const tokenHeatmap: SceneDefinition = {
  code: "02.HTM",
  title: "Token heatmap",
  metaStart: "Tokens per call",
  metaEnd: "Peak 18.4k",
  Drawing,
};
