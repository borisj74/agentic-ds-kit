import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { arc, disc, fix, polar, ray, SCENE_HEIGHT, SCENE_WIDTH, TAU, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./InvoiceSync.module.css";

const RADIUS = 116;
/** Hours of the day with a run. */
const RUNS = [0.5, 3.5, 4.5, 7.5, 11.5, 14, 15.5, 19.5, 21];
const NEXT = 3.5;
const NOW = 1.5;

/** Midnight is at the top. */
const angle = (hour: number) => TAU * (hour / 24 - 0.25);
const degrees = (hour: number) => `${hour * 15}deg`;
const clock = `${String(Math.floor(NEXT)).padStart(2, "0")}:${String((NEXT % 1) * 60).padStart(2, "0")}`;

const hours = times(24, (hour) => ray(126, hour % 6 ? 130 : 134, angle(hour))).join("");
const marks = RUNS.filter((hour) => hour !== NEXT).map((hour) => ray(RADIUS - 12, RADIUS + 12, angle(hour))).join("");
const quarters = [0, 6, 12, 18].map((hour) => {
  const [x, y] = polar(152, angle(hour));
  return { name: String(hour).padStart(2, "0"), x: fix(x), y: fix(y + 6) };
});
const vars = { "--now": degrees(NOW), "--next": degrees(NEXT), "--left": fix((1 - NOW / NEXT) * 10) / 10 };

function Drawing() {
  return (
    <g
      className={styles.scene}
      transform={`translate(${SCENE_WIDTH / 2} ${SCENE_HEIGHT / 2})`}
      style={vars as CSSProperties}
    >
      <path d={disc(0, 0, RADIUS)} className={paint.strongLine} />
      <path d={hours} className={paint.strongLine} />
      <path d={marks} className={paint.inkLine} strokeWidth={4} />
      <path d={arc(RADIUS, angle(0), angle(NEXT))} pathLength={1} className={`${paint.inkLine} ${styles.elapsed}`} strokeWidth={2} />
      <path d={ray(72, 96, angle(NEXT))} className={paint.accentLine} strokeWidth={2} />
      <g transform={`rotate(${NEXT * 15 - 90}) translate(${RADIUS} 0)`}>
        <path d={disc(0, 0, 12)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d="M-14 0H14" className={`${paint.accentLine} ${styles.next}`} strokeWidth={10} />
      </g>
      <g className={styles.now}>
        <path d={disc(0, -RADIUS, 6)} className={`${paint.groundFill} ${paint.inkLine}`} strokeWidth={2} />
      </g>
      {quarters.map(({ name, x, y }) => (
        <text key={name} x={x} y={y} textAnchor="middle" className={`${paint.note} ${paint.large}`}>{name}</text>
      ))}
      <text y={6} textAnchor="middle" className={paint.figure}>{clock}</text>
      <text y={32} textAnchor="middle" className={`${paint.note} ${paint.large}`}>next run</text>
    </g>
  );
}

export const invoiceSync: SceneDefinition = {
  code: "22.SCH",
  title: "Invoice sync",
  metaStart: `Next run ${clock}`,
  metaEnd: `${RUNS.length} a day`,
  Drawing,
};
