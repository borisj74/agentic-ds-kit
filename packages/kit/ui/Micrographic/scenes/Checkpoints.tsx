import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, disc, fix, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./Checkpoints.module.css";

const COUNT = 8;
/** The second attempt leaves the third checkpoint and has reached the sixth. */
const [FORK, REACHED] = [2, 5];
const [FIRST, SECOND, EDGE] = [112, 224, 16];
const random = seeded(31);
const at = (i: number) => fix(EDGE + (i * (SCENE_WIDTH - 2 * EDGE)) / (COUNT - 1));
const [forkAt, nextAt, reachedAt] = [at(FORK), at(FORK + 1), at(REACHED)];
const bend = fix((forkAt + nextAt) / 2);

const all = times(COUNT, (i) => i);
const grid = all.map((i) => `M${Math.floor(at(i)) + 0.5} 64V212`).join("");
const discs = (list: number[], y: number, r: number) => list.map((i) => disc(at(i), y, r)).join("");
const kept = discs(all.slice(0, FORK), FIRST, 6);
const replaced = discs(all.slice(FORK + 1), FIRST, 5.5);
const passed = all.slice(FORK + 1, REACHED);
const route = `M${forkAt} ${FIRST}C${bend} ${FIRST} ${bend} ${SECOND} ${nextAt} ${SECOND}H${reachedAt}`;

function Drawing() {
  return (
    <g className={styles.scene}>
      <g className={styles.attempt}>
        <path d={route} className={paint.accentLine} strokeWidth={3} />
        <path d={discs(passed, SECOND, 6)} className={paint.accentFill} />
        <g transform={`translate(${reachedAt} ${SECOND})`}>
          <path d={disc(0, 0, 9)} className={`${paint.accentFill} ${styles.pulse}`} />
          <path d={disc(0, 0, 9)} className={paint.groundFill} />
          <path d={disc(0, 0, 9)} className={paint.accentLine} strokeWidth={3} />
          <path d={disc(0, 0, 4)} className={paint.accentFill} />
        </g>
        {[...passed, REACHED].map((i) => (
          <text key={i} x={at(i)} y={SECOND + 36} textAnchor="middle" className={`${paint.label} ${paint.large}`}>
            {`${(0.4 + random(i + 1710) * 8).toFixed(1)}s`}
          </text>
        ))}
      </g>
      <g className={styles.cover} style={{ "--travel": `${SCENE_WIDTH - forkAt}px` } as CSSProperties}>
        <path d={box(forkAt, FIRST - 4, SCENE_WIDTH - forkAt, 160)} className={paint.groundFill} />
      </g>
      <path d={grid} className={paint.faintLine} />
      <path d={`M${forkAt + 12} ${FIRST}H${SCENE_WIDTH - EDGE}`} className={`${paint.inkLine} ${paint.deep}`} strokeDasharray="6 4" />
      <path d={`M${EDGE} ${FIRST}H${forkAt}`} className={paint.inkLine} strokeWidth={2} />
      <path d={kept} className={paint.inkFill} />
      <path d={replaced} className={paint.groundFill} />
      <path d={replaced} className={`${paint.inkLine} ${paint.deep}`} />
      <path d={disc(forkAt, FIRST, 9)} className={paint.groundFill} />
      <path d={disc(forkAt, FIRST, 9)} className={paint.accentLine} strokeWidth={3} />
      <path d={disc(forkAt, FIRST, 4)} className={paint.accentFill} />
      {all.map((i) => (
        <text key={i} x={at(i)} y={FIRST - 22} textAnchor="middle" className={`${i > FORK ? paint.note : paint.label} ${paint.large}`}>
          {`c${i + 1}`}
        </text>
      ))}
      <text x={0} y={32} className={`${paint.note} ${paint.large}`}>attempt 1</text>
      <text x={SCENE_WIDTH} y={32} textAnchor="end" className={`${paint.note} ${paint.large}`}>replaced</text>
      <text x={0} y={316} className={`${paint.label} ${paint.large}`}>attempt 2</text>
      <text x={SCENE_WIDTH} y={316} textAnchor="end" className={`${paint.label} ${paint.large}`}>{`from c${FORK + 1}`}</text>
    </g>
  );
}

export const checkpoints: SceneDefinition = {
  code: "15.CKP",
  title: "Checkpoints",
  metaStart: "Daily digest",
  metaEnd: `${COUNT} checkpoints`,
  Drawing,
};
