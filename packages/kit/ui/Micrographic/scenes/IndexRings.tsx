import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, fix, SCENE_HEIGHT, SCENE_WIDTH, seeded } from "./geometry";
import paint from "./paint.module.css";
import styles from "./IndexRings.module.css";

const SOURCES = ["docs", "repo", "wiki", "help", "blog", "api", "faq", "crm", "logs"];
/** The one source still being indexed. */
const INDEXING = SOURCES.indexOf("blog");
const COLUMNS = 3;
const [WIDTH, HEIGHT] = [SCENE_WIDTH / COLUMNS, SCENE_HEIGHT / (SOURCES.length / COLUMNS)];
const RADIUS = 32;
const random = seeded(38);

const rings = SOURCES.map((name, i) => ({
  name,
  x: WIDTH * ((i % COLUMNS) + 0.5),
  y: HEIGHT * (Math.floor(i / COLUMNS) + 0.5) - 12,
  level: i === INDEXING ? 0.45 : random(i + 2220) < 0.4 ? 1 : fix((0.45 + 0.5 * random(i + 2240)) * 100) / 100,
}));
const grid = `M${WIDTH + 0.5} 0V${SCENE_HEIGHT}M${WIDTH * 2 + 0.5} 0V${SCENE_HEIGHT}M0 ${HEIGHT + 0.5}H${SCENE_WIDTH}M0 ${HEIGHT * 2 + 0.5}H${SCENE_WIDTH}`;

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={grid} className={paint.faintLine} />
      {rings.map(({ name, x, y, level }, i) => (
        <g key={name} transform={`translate(${x} ${y})`} style={{ "--turn": i, "--level": level } as CSSProperties}>
          <path d={disc(0, 0, RADIUS)} className={`${paint.inkLine} ${paint.faint}`} strokeWidth={8} />
          {/* disc() runs from nine o'clock the other way round; this makes it clockwise from the top. */}
          <g transform="rotate(-90) scale(-1 1)">
            <path
              d={disc(0, 0, RADIUS)}
              pathLength={1}
              strokeDasharray={`${level} 1`}
              className={i === INDEXING ? `${paint.accentLine} ${styles.indexing}` : `${paint.inkLine} ${styles.indexed}`}
              strokeWidth={8}
            />
          </g>
          <text y={6} textAnchor="middle" className={`${paint.label} ${paint.large}`}>{`${Math.round(level * 100)}%`}</text>
          <text y={RADIUS + 24} textAnchor="middle" className={`${i === INDEXING ? paint.label : paint.note} ${paint.large}`}>{name}</text>
        </g>
      ))}
    </g>
  );
}

export const indexRings: SceneDefinition = {
  code: "20.IDX",
  title: "Index rings",
  metaStart: "Knowledge base",
  metaEnd: `${SOURCES.length} sources`,
  Drawing,
};
