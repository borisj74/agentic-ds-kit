import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, fix, SCENE_WIDTH, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./NightlyBackup.module.css";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const [NIGHTS, TODAY] = [30, 19];
const FAILED = [2, 12];
const COLUMN = SCENE_WIDTH / WEEK.length;
const x = (column: number) => fix(COLUMN * (column + 0.5));

/** The month starts on a Monday. */
const nights = times(NIGHTS, (i) => ({ night: i + 1, x: x(i % 7), y: 68 + Math.floor(i / 7) * 60 }));
const ahead = nights.filter(({ night }) => night > TODAY).map((spot) => disc(spot.x, spot.y, 11.5)).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      {WEEK.map((day, i) => (
        <text key={i} x={x(i)} y={18} textAnchor="middle" className={`${paint.note} ${paint.large}`}>{day}</text>
      ))}
      <path d={`M0 32.5H${SCENE_WIDTH}`} className={paint.strongLine} />
      <path d={ahead} className={paint.strongLine} />
      {nights.slice(0, TODAY).map(({ night, x: left, y }) => (
        <g key={night} transform={`translate(${left} ${y})`} style={{ "--turn": night } as CSSProperties}>
          {night === TODAY ? <path d={disc(0, 0, 18)} className={`${paint.accentLine} ${styles.pulse}`} strokeWidth={3} /> : null}
          {night === TODAY ? <path d={disc(0, 0, 18)} className={paint.accentLine} strokeWidth={3} /> : null}
          {FAILED.includes(night) ? (
            <path d={`${disc(0, 0, 11)}M-7.8 7.8L7.8 -7.8`} className={`${paint.inkLine} ${styles.night}`} strokeWidth={2} />
          ) : (
            <path d={disc(0, 0, 12)} className={`${paint.inkFill} ${styles.night}`} />
          )}
        </g>
      ))}
    </g>
  );
}

export const nightlyBackup: SceneDefinition = {
  code: "23.CAL",
  title: "Nightly backup",
  metaStart: `${FAILED.length} failed`,
  metaEnd: `Day ${TODAY} of ${NIGHTS}`,
  Drawing,
};
