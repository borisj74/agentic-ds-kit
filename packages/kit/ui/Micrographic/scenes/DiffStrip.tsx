import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_HEIGHT, SCENE_WIDTH, seeded } from "./geometry";
import paint from "./paint.module.css";
import styles from "./DiffStrip.module.css";

/** Line number and kind, top to bottom. */
const LINES = [
  [48, "added"],
  [49, "added"],
  [50, "same"],
  [51, "same"],
  [52, "removed"],
  [52, "added"],
  [53, "same"],
] as const;
const SIGNS = { added: "+", removed: "−", same: "" };
const [GUTTER, LEFT] = [36, 72];
const ROW = SCENE_HEIGHT / LINES.length;
const random = seeded(37);

const lines = LINES.map(([number, kind], i) => {
  const x = LEFT + Math.floor(random(i + 1610) * 4) * 16;
  return { number, kind, x, y: ROW * (i + 0.5), width: fix((0.25 + 0.65 * random(i + 1660)) * (SCENE_WIDTH - 8 - x)) };
});

function Drawing() {
  return (
    <g className={styles.scene}>
      {lines.map(({ number, kind, x, y, width }, i) => (
        <g key={i} style={{ "--turn": i } as CSSProperties}>
          {kind === "added" ? (
            <path d={box(GUTTER, y - ROW / 2, SCENE_WIDTH - GUTTER, ROW)} className={`${paint.accentFill} ${styles.band}`} />
          ) : null}
          <text x={24} y={y + 6} textAnchor="end" className={`${kind === "added" ? paint.label : paint.note} ${paint.large}`}>{number}</text>
          <text x={GUTTER + 16} y={y + 6} textAnchor="middle" className={`${paint.label} ${paint.large}`}>{SIGNS[kind]}</text>
          <g transform={`translate(${x} ${y})`}>
            {kind === "added" ? <path d={box(0, -8, width, 16)} className={`${paint.accentFill} ${styles.added}`} /> : null}
            {kind === "removed" ? <path d={box(0.5, -7.5, width, 15)} className={`${paint.inkLine} ${styles.removed}`} /> : null}
            {kind === "same" ? <path d={box(0, -8, width, 16)} className={`${paint.inkFill} ${paint.soft}`} /> : null}
          </g>
        </g>
      ))}
      <path d={`M${GUTTER + 0.5} 0V${SCENE_HEIGHT}`} className={paint.strongLine} />
    </g>
  );
}

export const diffStrip: SceneDefinition = {
  code: "14.DIF",
  title: "Diff strip",
  metaStart: "rate-limit.ts",
  metaEnd: "Needs review",
  Drawing,
};
