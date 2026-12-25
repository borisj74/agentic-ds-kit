import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./ToolTrace.module.css";

const NAMES = ["plan_step", "search_docs", "read_file", "web_fetch", "query_db", "edit_file"];
const TRACKED = NAMES.indexOf("query_db");
const [LEFT, TRACK, FLOOR] = [128, 232, 312];
const ROW = FLOOR / NAMES.length;
const SECONDS = 2.4;
const random = seeded(14);

/** Each span starts before the one above it ends. */
const starts: number[] = [];
const lengths = NAMES.map((_, i) => 0.3 + random(i + 1100));
lengths.reduce((start, length, i) => {
  starts.push(start);
  return start + length * (0.3 + 0.7 * random(i + 1120));
}, 0);
const total = Math.max(...starts.map((start, i) => start + lengths[i]));

const spans = NAMES.map((name, i) => ({
  name,
  x: fix(LEFT + (starts[i] / total) * TRACK),
  y: ROW * (i + 0.5),
  width: (lengths[i] / total) * TRACK,
  seconds: ((lengths[i] / total) * SECONDS).toFixed(2),
  model: random(i + 1140) < 0.4,
}));

const column = (i: number) => fix(LEFT + (i / 8) * (TRACK - 1) + 0.5);
const grid = times(5, (i) => `M${column(i * 2)} 0V${FLOOR}`).join("");
const axis = `M${LEFT} 319.5h${TRACK}` + times(9, (i) => `M${column(i)} 319.5v${i % 2 ? 4 : 8}`).join("");
const leads = spans.slice(1).map(({ x, y }) => `M${fix(x + 0.5)} ${y - ROW + 8}V${y - 8}`).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={grid} className={paint.faintLine} />
      <path d={axis + leads} className={paint.strongLine} />
      {spans.map(({ name, x, y, width, seconds, model }, i) => (
        <g key={name}>
          <text x={0} y={y + 6} className={`${i === TRACKED ? paint.label : paint.note} ${paint.large}`}>{name}</text>
          <g transform={`translate(${x} ${y})`} style={{ "--turn": i } as CSSProperties}>
            <g className={styles.span}>
              <path
                d={box(0, -8, width, 16)}
                className={i === TRACKED ? `${paint.accentFill} ${styles.tracked}` : `${paint.inkFill} ${model ? paint.medium : ""}`}
              />
            </g>
          </g>
          <text x={SCENE_WIDTH} y={y + 6} textAnchor="end" className={`${paint.label} ${paint.large}`}>{`${seconds}s`}</text>
        </g>
      ))}
    </g>
  );
}

export const toolTrace: SceneDefinition = {
  code: "11.TRC",
  title: "Tool trace",
  metaStart: "Refund lookup",
  metaEnd: `${NAMES.length} spans`,
  Drawing,
};
