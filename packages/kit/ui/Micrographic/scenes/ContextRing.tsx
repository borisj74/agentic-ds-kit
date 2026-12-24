import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { arc, disc, fix, ray, SCENE_HEIGHT, SCENE_WIDTH, seeded, shares, TAU, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./ContextRing.module.css";

const [USED, WINDOW] = [136, 200];
const FULL = USED / WINDOW;
const RADIUS = 128;
const TOP = -TAU / 4;
const GAP = 0.02;
const SHADES = ["", paint.medium, paint.soft, paint.deep, paint.light, paint.deep];

const parts = shares(SHADES.length, seeded(27));
const largest = parts.indexOf(Math.max(...parts));
const segments = parts.map((part, i) => {
  const before = parts.slice(0, i).reduce((sum, other) => sum + other, 0);
  const [from, to] = [before * FULL, (before + part) * FULL];
  return { from, middle: (from + to) / 2, d: arc(RADIUS, TOP + from * TAU + GAP, TOP + to * TAU - GAP) };
});

const scale = times(72, (i) => ray(148, i % 6 ? 152 : 156, (i / 72) * TAU)).join("");
const ends = [...segments.map(({ from }) => from), FULL].map((turn) => ray(144, 164, TOP + turn * TAU)).join("");
const free = arc(RADIUS, TOP + FULL * TAU + GAP, TOP + TAU - GAP);

function Drawing() {
  return (
    <g className={styles.scene} transform={`translate(${SCENE_WIDTH / 2} ${SCENE_HEIGHT / 2})`}>
      <path d={scale} className={paint.strongLine} />
      <path d={free} className={`${paint.inkLine} ${paint.faint}`} strokeWidth={24} />
      {segments.map(({ d, middle }, i) => (
        <g key={i} className={styles.segment} style={{ "--turn": fix(middle * 100) / 100 } as CSSProperties}>
          <path d={d} className={i === largest ? paint.accentLine : `${paint.inkLine} ${SHADES[i]}`} strokeWidth={24} />
        </g>
      ))}
      <path d={ends} className={paint.inkLine} />
      <g className={styles.marker}>
        <path d={disc(0, -104, 5)} className={paint.accentFill} />
      </g>
      <text y={4} textAnchor="middle" className={paint.figure}>{`${Math.round(FULL * 100)}%`}</text>
      <text y={30} textAnchor="middle" className={`${paint.note} ${paint.large}`}>context used</text>
    </g>
  );
}

export const contextRing: SceneDefinition = {
  code: "01.CTX",
  title: "Context ring",
  metaStart: `${USED}k of ${WINDOW}k`,
  metaEnd: "Support agent",
  Drawing,
};
