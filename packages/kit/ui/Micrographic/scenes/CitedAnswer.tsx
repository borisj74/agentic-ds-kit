import type { SceneDefinition } from "./scene.types";
import { box, SCENE_WIDTH } from "./geometry";
import paint from "./paint.module.css";
import styles from "./CitedAnswer.module.css";

/** Length of each line of the answer, and the source it ends on. */
const LINES = [
  { width: 372 },
  { width: 304, source: 1 },
  { width: 388 },
  { width: 336 },
  { width: 296, source: 2 },
  { width: 372 },
  { width: 344 },
  { width: 320, source: 3 },
  { width: 176 },
];
const SHOWN = 2;
const [ROW, HEIGHT] = [28, 12];
/** Where the cited words start on their line. */
const START = 72;
const y = (line: number) => 4 + line * ROW;

const cited = LINES.findIndex(({ source }) => source === SHOWN);
const { width } = LINES[cited];
const middle = y(cited) + HEIGHT / 2;
const text = LINES.map((line, i) =>
  i === cited ? box(0, y(i), START - 8, HEIGHT) + box(START, y(i), width - START, HEIGHT) : box(0, y(i), line.width, HEIGHT),
).join("");
const SOURCE = { x: 212, y: 284, w: SCENE_WIDTH - 212, h: 44 };

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={text} className={`${paint.inkFill} ${paint.soft}`} />
      <g transform={`translate(${START} ${y(cited)})`}>
        <path d={box(0, 0, width - START, HEIGHT)} className={`${paint.accentFill} ${styles.cited}`} />
      </g>
      {LINES.map((line, i) =>
        line.source ? (
          <text key={i} x={line.width + 8} y={y(i) + 12} className={`${i === cited ? paint.label : paint.note} ${paint.large}`}>
            {`[${line.source}]`}
          </text>
        ) : null,
      )}
      <path d={`M${width + 48} ${middle}H416V${SOURCE.y}`} pathLength={1} className={`${paint.accentLine} ${styles.link}`} strokeWidth={2} />
      <text x={0} y={SOURCE.y + SOURCE.h / 2 + 6} className={`${paint.note} ${paint.large}`}>source</text>
      <path d={box(SOURCE.x + 1, SOURCE.y + 1, SOURCE.w - 2, SOURCE.h - 2)} className={paint.strongLine} />
      <g className={styles.source}>
        <path d={box(SOURCE.x + 1, SOURCE.y + 1, SOURCE.w - 2, SOURCE.h - 2)} className={paint.accentLine} strokeWidth={2} />
        <text x={SOURCE.x + 16} y={SOURCE.y + SOURCE.h / 2 + 6} className={`${paint.label} ${paint.large}`}>{`[${SHOWN}] refund policy`}</text>
      </g>
    </g>
  );
}

export const citedAnswer: SceneDefinition = {
  code: "26.CIT",
  title: "Cited answer",
  metaStart: `${LINES.filter(({ source }) => source).length} sources`,
  metaEnd: `Showing [${SHOWN}]`,
  Drawing,
};
