import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { box, disc, polar, polyline, SCENE_WIDTH, seeded, TAU, times, type Point } from "./geometry";
import paint from "./paint.module.css";
import styles from "./ReleaseStamp.module.css";

/** Sample copy: the drawing does not know the app's real version. */
const VERSION = "1.0.0";
const BARS = 59;
const BITS = 72;
const EDGE = 4;
const [STAMP_X, STAMP_Y] = [336, 216];
const TEXT_RADIUS = 72;
const random = seeded(78);

const barPitch = SCENE_WIDTH / BARS;
const barcode = times(BARS, (i) =>
  box(i * barPitch, 8, barPitch * [0.3, 0.5, 0.8][Math.floor(random(i + 4200) * 3)], 56),
).join("");
const commit = times(12, (i) => "0123456789abcdef"[Math.floor(random(i + 4300) * 16)]).join("");

const bits = times(BITS, (i) => ({ x: (i % 12) * 16, y: 208 + Math.floor(i / 12) * 20, on: random(i + 4400) < 0.5 }));
const bitsOn = bits.map(({ x, y, on }) => (on ? box(x, y, 12, 16) : "")).join("");
const bitsOff = bits.map(({ x, y, on }) => (on ? "" : box(x + 0.5, y + 0.5, 11, 15))).join("");

/** Letters as strokes on a 4 by 6 grid, so they can follow the ring in any font. */
const GLYPHS: Record<string, Point[][]> = {
  V: [[[0, 0], [2, 6], [4, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  R: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[2, 3], [4, 6]]],
  I: [[[2, 0], [2, 6]]],
  F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
  D: [[[0, 0], [2.5, 0], [4, 1.5], [4, 4.5], [2.5, 6], [0, 6], [0, 0]]],
};

const WORDS = "VERIFIED.VERIFIED.";
let letters = "";
let stops = "";
[...WORDS].forEach((char, i) => {
  const angle = -0.3 + (i / WORDS.length) * TAU;
  if (char === ".") {
    stops += disc(...polar(TEXT_RADIUS, angle), 2.5);
    return;
  }
  for (const stroke of GLYPHS[char]) {
    letters += polyline(
      stroke.map(([gx, gy]): Point => {
        const across = (gx - 2) * 2.5;
        const [px, py] = polar(TEXT_RADIUS - (gy - 3) * 2.5, angle);
        return [px - across * Math.sin(angle), py + across * Math.cos(angle)];
      }),
    );
  }
});

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={barcode} className={paint.inkFill} />
      <g className={styles.scan} style={{ "--travel": `${SCENE_WIDTH - 2 * EDGE}px`, "--rest": 0.66 } as CSSProperties}>
        <path d={`M${EDGE} 8V64`} className={paint.groundLine} strokeWidth={6} />
        <path d={`M${EDGE} 0V72`} className={paint.accentLine} strokeWidth={2} />
      </g>
      <text x={0} y={120} className={styles.version}>{`v${VERSION}`}</text>
      <text x={0} y={152} className={paint.note}>sample-app</text>
      <text x={0} y={176} className={paint.label}>{`commit ${commit}`}</text>
      <path d={bitsOff} className={paint.strongLine} />
      <path d={bitsOn} className={paint.inkFill} />
      <g transform={`translate(${STAMP_X} ${STAMP_Y})`}>
        <path d={disc(0, 0, 92)} className={paint.accentLine} strokeWidth={2} />
        <path d={disc(0, 0, 87) + disc(0, 0, 56)} className={paint.accentLine} />
        <g className={styles.ring}>
          <path d={letters} className={paint.accentLine} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <path d={stops} className={paint.accentFill} />
        </g>
        <path d="M-24 2L-6 20L26 -18" className={paint.accentLine} strokeWidth={4} />
      </g>
    </g>
  );
}

export const releaseStamp: SceneDefinition = {
  code: "40.STM",
  title: "Release build",
  metaStart: `Build ${VERSION} // Verified`,
  metaEnd: `${BITS} bits`,
  Drawing,
};
