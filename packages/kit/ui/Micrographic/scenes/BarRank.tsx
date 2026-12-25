import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_HEIGHT, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./BarRank.module.css";

const TOOLS = ["edit_file", "read_log", "web_fetch", "open_pr", "send_mail"];
const [LEFT, TRACK] = [112, 272];
const FULL = 480;
const ROW = SCENE_HEIGHT / TOOLS.length;
const random = seeded(56);

/** Each tool is called a bit less than the one above it. */
const calls = TOOLS.map((_, i) =>
  Math.round(FULL * 0.88 * times(i, (k) => 0.62 + 0.32 * random(k + 72)).reduce((value, step) => value * step, 1)),
);
const middle = (i: number) => fix(ROW * (i + 0.5));

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={TOOLS.map((_, i) => box(LEFT, middle(i) - 12, TRACK, 24)).join("")} className={`${paint.inkFill} ${paint.faint}`} />
      {TOOLS.map((tool, i) => (
        <g key={tool}>
          <text x={0} y={fix(middle(i) + 6)} className={`${i ? paint.note : paint.label} ${paint.large}`}>{tool}</text>
          <g transform={`translate(${LEFT} ${middle(i)})`} style={{ "--turn": fix(i) } as CSSProperties}>
            <path d={box(0, -12, (TRACK * calls[i]) / FULL, 24)} className={`${i ? paint.inkFill : paint.accentFill} ${styles.bar}`} />
          </g>
          <text x={SCENE_WIDTH} y={fix(middle(i) + 6)} textAnchor="end" className={`${paint.label} ${paint.large}`}>{calls[i]}</text>
        </g>
      ))}
    </g>
  );
}

export const barRank: SceneDefinition = {
  code: "07.RNK",
  title: "Bar rank",
  metaStart: "Tool calls",
  metaEnd: "Last 7 days",
  Drawing,
};
