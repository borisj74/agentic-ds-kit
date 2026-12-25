import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, disc, fix, SCENE_HEIGHT, SCENE_WIDTH } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RunLog.module.css";

const LOG = [
  { command: "npm run build", exit: 0 },
  { command: "npx tsc --noEmit", exit: 0 },
  { command: "npm run lint", exit: 1 },
  { command: "npx eslint --fix", exit: 0 },
  { command: "npm test", exit: 0 },
];
const TYPED = "git status --short";
const ROW = SCENE_HEIGHT / (LOG.length + 1);
const LEFT = 28;
/** One mono letter at the large label size. */
const LETTER = 10.8;
const typed = fix(TYPED.length * LETTER);
const last = ROW * (LOG.length + 0.5);

const rules = LOG.map((_, i) => `M0 ${ROW * (i + 1) + 0.5}H${SCENE_WIDTH}`).join("");
const dots = (failed: boolean) =>
  LOG.map(({ exit }, i) => (exit > 0 === failed ? disc(6, ROW * (i + 0.5), failed ? 4.5 : 5) : "")).join("");

function Drawing() {
  return (
    <g className={styles.scene} style={{ "--typed": `${typed}px` } as CSSProperties}>
      <path d={rules} className={paint.faintLine} />
      <path d={dots(false)} className={paint.inkFill} />
      <path d={dots(true)} className={paint.inkLine} />
      {LOG.map(({ command, exit }, i) => {
        const type = `${exit ? paint.label : paint.note} ${paint.large}`;
        return (
          <g key={command}>
            <text x={LEFT} y={ROW * (i + 0.5) + 6} className={type}>{command}</text>
            <text x={SCENE_WIDTH} y={ROW * (i + 0.5) + 6} textAnchor="end" className={type}>{`exit ${exit}`}</text>
          </g>
        );
      })}
      <text x={LEFT} y={last + 6} className={`${paint.label} ${paint.large}`}>{TYPED}</text>
      <g className={styles.typing}>
        <path d={box(LEFT, last - 14, typed + 2, 28)} className={paint.groundFill} />
        <path d={box(LEFT + 2, last - 11, 10, 22)} className={`${paint.accentFill} ${styles.cursor}`} />
      </g>
      <path d={box(SCENE_WIDTH - 88, last - 14, 88, 28)} className={paint.groundFill} />
      <text x={SCENE_WIDTH} y={last + 6} textAnchor="end" className={`${paint.label} ${paint.large}`}>running</text>
      <g transform={`translate(6 ${last})`}>
        <path d={disc(0, 0, 5)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 5)} className={paint.accentFill} />
      </g>
    </g>
  );
}

export const runLog: SceneDefinition = {
  code: "12.LOG",
  title: "Run log",
  metaStart: "Release check",
  metaEnd: "1 running",
  Drawing,
};
