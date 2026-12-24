import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, polar, polyline, SCENE_HEIGHT, SCENE_WIDTH, seeded, TAU, times, type Point } from "./geometry";
import paint from "./paint.module.css";
import styles from "./RequestFlow.module.css";

const SIDE = 16;
const STREAMS = 3;
const SEED = 49;
const [CELL_W, CELL_H] = [SCENE_WIDTH / SIDE, SCENE_HEIGHT / SIDE];
const STROKE = CELL_H * 0.72;
const random = seeded(SEED);
const p = times(5, (i) => random(i + 3300));

function angleAt(x: number, y: number): number {
  const [u, v] = [x / SCENE_WIDTH, y / SCENE_WIDTH];
  return (
    p[4] * TAU +
    1.1 * Math.sin(TAU * (u * (0.6 + 0.5 * p[0]) + v * 0.4 + p[1])) +
    0.9 * Math.cos(TAU * (v * (0.7 + 0.5 * p[2]) - u * 0.3 + p[3]))
  );
}

const field = times(SIDE * SIDE, (i) => {
  const [x, y] = [((i % SIDE) + 0.5) * CELL_W, (Math.floor(i / SIDE) + 0.5) * CELL_H];
  const [dx, dy] = polar(STROKE / 2, angleAt(x, y));
  return polyline([[x - dx, y - dy], [x + dx, y + dy]]);
}).join("");

/** Follows the field from a start point until it leaves the box. */
function walk([startX, startY]: Point, direction: 1 | -1): Point[] {
  const points: Point[] = [];
  let [x, y] = [startX, startY];
  for (let i = 0; i < 60; i++) {
    const [dx, dy] = polar(6, angleAt(x, y));
    x += direction * dx;
    y += direction * dy;
    if (x < 4 || x > SCENE_WIDTH - 4 || y < 4 || y > SCENE_HEIGHT - 4) break;
    points.push([x, y]);
  }
  return points;
}

const streams = times(STREAMS, (k) => {
  const start: Point = [
    SCENE_WIDTH * (0.2 + 0.3 * k + 0.1 * (random(k + 3310) - 0.5)),
    SCENE_HEIGHT * (0.25 + 0.5 * random(k + 3320)),
  ];
  const points = [...walk(start, -1).reverse(), start, ...walk(start, 1)];
  const [endX, endY] = points[points.length - 1];
  return { path: polyline(points), end: disc(endX, endY, 4) };
});

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={field} className={`${paint.inkLine} ${paint.medium}`} />
      {streams.map(({ path, end }, i) => (
        <g key={i}>
          <path d={path} className={paint.accentLine} strokeWidth={2} strokeLinejoin="round" />
          <path
            d={path}
            pathLength={1}
            className={`${paint.accentLine} ${styles.pulse}`}
            strokeWidth={5}
            strokeLinejoin="round"
            style={{ "--turn": i / STREAMS } as CSSProperties}
          />
          <path d={end} className={paint.accentFill} />
        </g>
      ))}
    </g>
  );
}

export const requestFlow: SceneDefinition = {
  code: "31.FLO",
  title: "Request flow",
  metaStart: `Field ${SIDE}×${SIDE} // Seed ${SEED}`,
  metaEnd: `${STREAMS} streamlines`,
  Drawing,
};
