import type { SceneDefinition } from "./scene.types";
import { disc, fix, SCENE_WIDTH, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./BranchMerge.module.css";

const EDGE = 16;
const PULL_REQUEST = "#422";
const BUILD = 0.7;
/** Which lane each commit sits on: 0 main, 1 the merged branch, 2 and 3 side branches. */
const COMMITS = [0, 0, 1, 2, 0, 3, 3, 0, 3, 3, 3, 0];
const LANES = [168, 104, 232, 288];
const MERGE = 4;

const x = (commit: number) => EDGE + (commit * (SCENE_WIDTH - 2 * EDGE)) / (COMMITS.length - 1);

/** Leaves main at `from`, runs along its lane, and joins main again at `to` when there is one. */
function branch(lane: number, from: number, last: number, to?: number): string {
  const y = LANES[lane];
  const bend = (x(from) + x(from + 1)) / 2;
  const out = `M${fix(x(from))} ${LANES[0]}C${fix(bend)} ${LANES[0]} ${fix(bend)} ${y} ${fix(x(from + 1))} ${y}H${fix(x(last))}`;
  if (to === undefined) return out;
  const back = (x(last) + x(to)) / 2;
  return `${out}C${fix(back)} ${y} ${fix(back)} ${LANES[0]} ${fix(x(to))} ${LANES[0]}`;
}

const merged = branch(1, 1, 3, MERGE);
const sides = branch(2, 0, 6, 7) + branch(3, MERGE, 10);
const grid = times(COMMITS.length, (i) => `M${Math.floor(x(i)) + 0.5} 72V312`).join("");
const dots = (lanes: number[], r: number) =>
  COMMITS.map((lane, i) => (i !== MERGE && lanes.includes(lane) ? disc(x(i), LANES[lane], r) : "")).join("");
const mergeX = fix(x(MERGE));

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={grid} className={paint.faintLine} />
      <path d={sides} className={paint.strongLine} strokeWidth={2} />
      <path d={merged} className={paint.strongLine} strokeWidth={2} />
      <path d={`M${EDGE} ${LANES[0]}H${SCENE_WIDTH - EDGE}`} className={paint.inkLine} strokeWidth={2} />
      <path d={merged} pathLength={1} className={`${paint.accentLine} ${styles.branch}`} strokeWidth={2} />
      <path d={dots([0, 1, 2, 3], 7)} className={paint.groundFill} />
      <path d={dots([0], 5)} className={paint.inkFill} />
      <path d={dots([1], 5)} className={paint.accentFill} />
      <path d={dots([2, 3], 4.5)} className={paint.inkLine} />
      <path d={`M${mergeX} 160V56`} className={paint.accentLine} />
      <g transform={`translate(${mergeX} ${LANES[0]})`}>
        <path d={disc(0, 0, 8)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 8)} className={`${paint.groundFill} ${paint.accentLine}`} strokeWidth={2} />
        <path d={disc(0, 0, 4)} className={paint.accentFill} />
      </g>
      <rect x={mergeX - 36} y={32} width={72} height={24} rx={4} className={`${paint.groundFill} ${paint.accentLine}`} />
      <text x={mergeX} y={48} textAnchor="middle" className={paint.label}>{PULL_REQUEST}</text>
      <path d={`M${EDGE} 328H${SCENE_WIDTH - EDGE}`} className={`${paint.inkLine} ${paint.soft}`} strokeWidth={4} />
      <g transform={`translate(${EDGE} 328)`}>
        <path d={`M0 0H${fix((SCENE_WIDTH - 2 * EDGE) * BUILD)}`} className={`${paint.inkLine} ${styles.build}`} strokeWidth={4} />
      </g>
      <text x={0} y={12} className={paint.label}>fix/refunds to main</text>
      <text x={SCENE_WIDTH} y={12} textAnchor="end" className={paint.note}>{`${COMMITS.length} commits`}</text>
    </g>
  );
}

export const branchMerge: SceneDefinition = {
  code: "35.MRG",
  title: "Refund fix",
  metaStart: `PR ${PULL_REQUEST} // Merged`,
  metaEnd: `Build ${Math.round(BUILD * 100)}%`,
  Drawing,
};
