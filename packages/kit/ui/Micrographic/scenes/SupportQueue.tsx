import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./SupportQueue.module.css";

/** Cards at rest in each column. One more is on its way from review to done, and counts in review. */
const COLUMNS = [
  { name: "queued", cards: 3 },
  { name: "active", cards: 5 },
  { name: "review", cards: 2, leaving: 1 },
  { name: "done", cards: 3 },
];
const TASKS = COLUMNS.reduce((sum, { cards, leaving = 0 }) => sum + cards + leaving, 0);
const [PITCH, WIDTH] = [112, 96];
const [TOP, ROW, HEIGHT] = [40, 56, 48];
const random = seeded(5);

const spot = (column: number, row: number) => ({ x: column * PITCH, y: TOP + row * ROW });
const cards = COLUMNS.flatMap(({ cards: count }, column) => times(count, (row) => spot(column, row)));
const frame = (x: number, y: number) => box(x + 0.5, y + 0.5, WIDTH - 1, HEIGHT - 1);
const frames = cards.map(({ x, y }) => frame(x, y)).join("");
const titles = cards.map(({ x, y }, i) => box(x + 8, y + 12, 36 + random(i) * 40, 5)).join("");
const notes = cards.map(({ x, y }, i) => box(x + 8, y + 28, 20 + random(i + 50) * 24, 5)).join("");

const [from, to] = [spot(2, 2), spot(3, 3)];
const slots = frame(from.x, from.y) + frame(to.x, to.y);
const vars = { "--across": `${to.x - from.x}px`, "--down": `${to.y - from.y}px` };

function Drawing() {
  return (
    <g className={styles.scene} style={vars as CSSProperties}>
      {COLUMNS.map(({ name, cards: count, leaving = 0 }, i) => (
        <g key={name}>
          <text x={i * PITCH} y={18} className={`${paint.label} ${paint.large}`}>{name}</text>
          <text x={i * PITCH + WIDTH} y={18} textAnchor="end" className={`${paint.note} ${paint.large}`}>{count + leaving}</text>
          <path d={`M${i * PITCH} 30.5h${WIDTH}`} className={paint.strongLine} />
        </g>
      ))}
      <path d={slots} className={paint.strongLine} strokeDasharray="4 4" />
      <path d={frames} className={paint.strongLine} />
      <path d={titles} className={paint.inkFill} />
      <path d={notes} className={`${paint.inkFill} ${paint.light}`} />
      <g transform={`translate(${fix(from.x)} ${fix(from.y)})`}>
        <g className={styles.card}>
          <path d={frame(0, 0)} className={paint.groundFill} />
          <path d={frame(0, 0)} className={`${paint.accentFill} ${paint.soft}`} />
          <path d={box(1, 1, WIDTH - 2, HEIGHT - 2)} className={paint.accentLine} strokeWidth={2} />
          <path d={box(8, 12, 60, 5)} className={paint.accentFill} />
          <path d={box(8, 28, 32, 5)} className={`${paint.accentFill} ${paint.deep}`} />
        </g>
      </g>
    </g>
  );
}

export const supportQueue: SceneDefinition = {
  code: "24.KBN",
  title: "Support queue",
  metaStart: `${TASKS} tasks`,
  metaEnd: "1 moving",
  Drawing,
};
