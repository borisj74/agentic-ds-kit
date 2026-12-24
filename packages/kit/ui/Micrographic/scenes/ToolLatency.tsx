import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, fix, polyline, SCENE_WIDTH, seeded, TAU, times, type Point } from "./geometry";
import paint from "./paint.module.css";
import styles from "./ToolLatency.module.css";

const TRACES = 17;
const [TOP, FLOOR] = [112, 316];
const STEP = 8;
const random = seeded(46);

const peakX = 56 + 0.63 * (SCENE_WIDTH - 112);
const main = Math.floor(TRACES * (0.35 + 0.15 * random(3500)));
const spread = 44 + 28 * random(3501);
const sideX = (peakX + SCENE_WIDTH * (0.35 + 0.3 * random(3502))) % SCENE_WIDTH;
const bell = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));

const baseline = (i: number) => TOP + (i * (FLOOR - TOP)) / (TRACES - 1);

/** Height of trace i above its baseline: one shared peak, a smaller side hill and some noise. */
function lift(x: number, i: number): number {
  const peak = 84 * bell(i - main, TRACES * (i < main ? 0.12 : 0.28)) * bell(x - peakX, spread);
  const side = 26 * bell(x - sideX, 48) * bell(i - TRACES * random(3503), TRACES * 0.3);
  const noise =
    3 * Math.sin(x * (0.05 + 0.02 * random(3504)) + i * 0.5 + random(3505) * TAU) +
    2 * Math.sin(x * 0.11 + i * 0.9 + random(3506) * TAU);
  return peak + side + noise + 5;
}

const traces = times(TRACES, (i) => {
  const points: Point[] = times(SCENE_WIDTH / STEP + 1, (k) => [k * STEP, baseline(i) - lift(k * STEP, i)]);
  const line = polyline(points);
  // Each trace hides what is behind it.
  return { points, line, ground: `${line}V${fix(baseline(i) + 8)}H0z` };
});

const [topX, topY] = traces[main].points.reduce((best, point) => (point[1] < best[1] ? point : best));

function Drawing() {
  return (
    <g className={styles.scene}>
      {traces.map(({ line, ground }, i) =>
        i === main ? (
          // The marked trace stays put, so its P95 marker stays on it.
          <g key={i}>
            <path d={ground} className={paint.groundFill} />
            <path d={line} className={paint.accentLine} strokeWidth={2} strokeLinejoin="round" />
          </g>
        ) : (
          <g key={i} className={styles.trace} style={{ "--turn": fix((i * 0.3) % 2) } as CSSProperties}>
            <path d={ground} className={paint.groundFill} />
            <path d={line} className={i % 4 ? `${paint.inkLine} ${paint.medium}` : paint.inkLine} strokeLinejoin="round" />
          </g>
        ),
      )}
      <path d={`M${fix(topX)} ${fix(topY - 8)}V24`} className={paint.accentLine} />
      <g transform={`translate(${fix(topX)} ${fix(topY)})`}>
        <path d={disc(0, 0, 5)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 5)} className={paint.accentFill} />
      </g>
      <text x={fix(topX)} y={16} textAnchor="middle" className={paint.label}>P95</text>
    </g>
  );
}

export const toolLatency: SceneDefinition = {
  code: "33.TOP",
  title: "Tool latency",
  metaStart: `${TRACES} traces // Last 24 h`,
  metaEnd: "Peak at P95",
  Drawing,
};
