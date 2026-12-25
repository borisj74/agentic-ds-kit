import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./EvalGrid.module.css";

const [COLUMNS, ROWS] = [16, 4];
const CELL = SCENE_WIDTH / COLUMNS;
const [BASELINE, CANDIDATE] = [48, 204];
const random = seeded(19);
const roll = (i: number) => (random(i) + 0.2) % 1;

/** The same cases for both versions. The candidate fixes some and loses a few that passed before. */
const cases = times(COLUMNS * ROWS, (i) => {
  const before = roll(i + 1300) < 0.8;
  const luck = roll(i + 1400);
  const lost = before && luck < 0.05;
  return { column: Math.floor(i / ROWS), row: i % ROWS, before, lost, after: !lost && (before || luck < 0.6) };
});
type Case = (typeof cases)[number];

const cell = ({ column, row }: Case, top: number) => box(column * CELL + 2, top + row * CELL + 2, CELL - 4, CELL - 4);
const slash = ({ column, row }: Case, top: number) =>
  `M${column * CELL + 2} ${top + (row + 1) * CELL - 2}l${CELL - 4} ${4 - CELL}`;
const cells = (list: Case[], top: number) => list.map((item) => cell(item, top)).join("");
const slashes = (list: Case[], top: number) => list.map((item) => slash(item, top)).join("");
const share = (list: Case[]) => `${Math.round((list.length / cases.length) * 100)}% pass`;

const passedBefore = cases.filter(({ before }) => before);
const failedBefore = cases.filter(({ before }) => !before);
const passedAfter = cases.filter(({ after }) => after);
const failedAfter = cases.filter(({ after, lost }) => !after && !lost);
const lost = cases.filter((item) => item.lost);

function Drawing() {
  return (
    <g className={styles.scene}>
      <text x={2} y={BASELINE - 12} className={`${paint.note} ${paint.large}`}>baseline</text>
      <text x={SCENE_WIDTH - 2} y={BASELINE - 12} textAnchor="end" className={`${paint.note} ${paint.large}`}>{share(passedBefore)}</text>
      <path d={cells(passedBefore, BASELINE)} className={`${paint.inkFill} ${paint.medium}`} />
      <path
        d={cells(failedBefore, BASELINE) + slashes(failedBefore, BASELINE)}
        className={`${paint.inkLine} ${paint.deep}`}
      />
      <text x={2} y={CANDIDATE - 12} className={`${paint.label} ${paint.large}`}>candidate</text>
      <text x={SCENE_WIDTH - 2} y={CANDIDATE - 12} textAnchor="end" className={`${paint.label} ${paint.large}`}>{share(passedAfter)}</text>
      {times(COLUMNS, (i) => (
        <path
          key={i}
          d={cells(passedAfter.filter(({ column }) => column === i), CANDIDATE)}
          className={`${paint.inkFill} ${styles.column}`}
          style={{ "--turn": i } as CSSProperties}
        />
      ))}
      <path
        d={cells(failedAfter, CANDIDATE) + slashes(failedAfter, CANDIDATE)}
        className={`${paint.inkLine} ${paint.deep}`}
      />
      <g className={styles.lost}>
        <path d={cells(lost, CANDIDATE)} className={paint.accentFill} />
        <path d={slashes(lost, CANDIDATE)} className={paint.groundLine} strokeWidth={3} />
      </g>
    </g>
  );
}

export const evalGrid: SceneDefinition = {
  code: "13.EVL",
  title: "Eval grid",
  metaStart: "V13 vs V12",
  metaEnd: `${cases.length} cases`,
  Drawing,
};
