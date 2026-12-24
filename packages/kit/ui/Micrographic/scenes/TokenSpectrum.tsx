import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, SCENE_WIDTH, seeded, TAU, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./TokenSpectrum.module.css";

const SWATCHES = [
  { name: "chart-1", tone: styles.chart1 },
  { name: "chart-2", tone: styles.chart2 },
  { name: "chart-3", tone: styles.chart3 },
  { name: "chart-4", tone: styles.chart4 },
  { name: "chart-5", tone: styles.chart5 },
  { name: "chart-6", tone: styles.chart6 },
  { name: "brand", tone: styles.brand },
];

/** The track runs in hue order: amber, teal, blues, violet, then slate. */
const BANDS = [styles.chart3, styles.chart2, styles.chart1, styles.chart6, styles.brand, styles.chart4, styles.chart5];
const BARS_PER_BAND = 6;
const BAND = SCENE_WIDTH / BANDS.length;
const PITCH = BAND / BARS_PER_BAND;
const FOOT = 212;
const GAP = 8;
const SWATCH = (SCENE_WIDTH - GAP * SWATCHES.length) / SWATCHES.length;
/** The marker stays inside the chart-1 band, so the readout under the track stays true. */
const MARKER = BAND * 2.5;
const random = seeded(78);

const bars = BANDS.map((_, band) =>
  times(BARS_PER_BAND, (k) => {
    const i = band * BARS_PER_BAND + k;
    const wave = 0.3 * Math.sin((i / (BANDS.length * BARS_PER_BAND)) * TAU * 1.5 + random(3200) * TAU);
    const height = 16 + 64 * (0.5 + wave + 0.4 * (random(i + 3210) - 0.5));
    return box(i * PITCH, -height, PITCH - 2, height);
  }).join(""),
);

function Drawing() {
  return (
    <>
      {SWATCHES.map(({ name, tone }, i) => {
        const x = GAP / 2 + i * (SWATCH + GAP);
        const picked = name === "brand";
        return (
          <g key={name}>
            <path d={box(x, 8, SWATCH, 56)} className={tone} />
            {picked ? <path d={box(x - 3, 5, SWATCH + 6, 62)} className={paint.inkLine} strokeWidth={2} /> : null}
            <text x={x + SWATCH / 2} y={88} textAnchor="middle" className={picked ? paint.label : paint.note}>
              {name}
            </text>
          </g>
        );
      })}
      <g transform={`translate(0 ${FOOT})`}>
        {bars.map((d, i) => (
          <path key={i} d={d} className={`${BANDS[i]} ${styles.bars}`} style={{ "--turn": i / BANDS.length } as CSSProperties} />
        ))}
      </g>
      {BANDS.map((tone, i) => (
        <path key={i} d={box(i * BAND, 216, BAND, 12)} className={tone} />
      ))}
      <g className={styles.marker} style={{ "--reach": `${Math.floor(BAND / 2 - 8)}px` } as CSSProperties}>
        <path d={`M${MARKER} 120V210`} className={paint.inkLine} />
        <path d={box(MARKER - 5, 210, 10, 24)} className={`${paint.groundFill} ${paint.inkLine}`} strokeWidth={2} />
      </g>
      <path d={`M0 255.5H${SCENE_WIDTH}`} className={paint.faintLine} />
      <path d={box(0, 272, 16, 16)} className={styles.chart1} />
      <text x={28} y={284} className={paint.label}>--chart-1</text>
      <text x={SCENE_WIDTH} y={284} textAnchor="end" className={paint.note}>marker</text>
      <path d={box(0, 304, 16, 16)} className={styles.brand} />
      <text x={28} y={316} className={paint.label}>--text-brand</text>
      <text x={SCENE_WIDTH} y={316} textAnchor="end" className={paint.note}>accent</text>
    </>
  );
}

export const tokenSpectrum: SceneDefinition = {
  code: "30.SPC",
  title: "Token spectrum",
  metaStart: "Chart 1–6 + brand",
  metaEnd: `${SWATCHES.length} tokens`,
  Drawing,
};
