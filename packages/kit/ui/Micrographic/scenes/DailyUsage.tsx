import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./DailyUsage.module.css";

const DAYS = 27;
const [RIGHT, FLOOR, TALL] = [372, 300, 288];
const SLOT = RIGHT / DAYS;
const LIMIT = 0.738;
const random = seeded(85);
const weekday = Math.floor(random(2050) * 7);

/** Use drops by half at the weekend. */
const usage = times(DAYS, (i) => (0.2 + 0.75 * random(i + 2000)) * ((i + weekday) % 7 > 4 ? 0.5 : 1));
const tone = (value: number) => (value > LIMIT * 0.8 ? paint.deep : paint.light);
const limit = Math.round(FLOOR - LIMIT * TALL) + 0.5;

function Drawing() {
  return (
    <g className={styles.scene}>
      {usage.map((value, i) => (
        <g key={i} transform={`translate(${fix(i * SLOT + 2)} ${FLOOR})`} style={{ "--turn": i } as CSSProperties}>
          <g className={styles.day}>
            <path
              d={box(0, -value * TALL, SLOT - 4, value * TALL)}
              className={value > LIMIT ? `${paint.accentFill} ${styles.over}` : `${paint.inkFill} ${tone(value)}`}
            />
          </g>
        </g>
      ))}
      <path d={`M0 ${FLOOR + 0.5}H${RIGHT}`} className={paint.strongLine} />
      <path d={`M0 ${limit}H${RIGHT}`} className={paint.groundLine} strokeWidth={4} />
      <path d={`M0 ${limit}H${RIGHT}`} className={paint.inkLine} strokeWidth={2} strokeDasharray="6 4" />
      <text x={SCENE_WIDTH} y={limit + 6} textAnchor="end" className={`${paint.label} ${paint.large}`}>limit</text>
      <text x={2} y={FLOOR + 26} className={`${paint.note} ${paint.large}`}>day 1</text>
      <text x={RIGHT - 2} y={FLOOR + 26} textAnchor="end" className={`${paint.note} ${paint.large}`}>{`day ${DAYS}`}</text>
    </g>
  );
}

export const dailyUsage: SceneDefinition = {
  code: "18.USG",
  title: "Daily usage",
  metaStart: "Credits per day",
  metaEnd: `${DAYS} days`,
  Drawing,
};
