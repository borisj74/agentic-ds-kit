import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, SCENE_WIDTH, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./AgentFleet.module.css";

const [COLUMNS, ROWS] = [3, 4];
const [WIDTH, HEIGHT, GAP] = [136, 56, 32];
const RUNNING = [3, 4, 8, 9, 11];
const FAILED = [2, 7];

const agents = times(COLUMNS * ROWS, (i) => ({
  number: i + 1,
  name: `agent-${String(i + 1).padStart(2, "0")}`,
  x: ((i % COLUMNS) * (SCENE_WIDTH - WIDTH)) / (COLUMNS - 1),
  y: 8 + Math.floor(i / COLUMNS) * (HEIGHT + GAP),
  turn: RUNNING.indexOf(i + 1),
  failed: FAILED.includes(i + 1),
}));

function Drawing() {
  return (
    <g className={styles.scene}>
      {agents.map(({ number, name, x, y, turn, failed }) => {
        const running = turn >= 0;
        const chip = { x: 1, y: 1, width: WIDTH - 2, height: HEIGHT - 2, rx: 8 };
        return (
          <g key={number} transform={`translate(${x} ${y})`} style={running ? ({ "--turn": turn } as CSSProperties) : undefined}>
            {running ? <rect {...chip} className={`${paint.accentFill} ${styles.glow}`} /> : null}
            <rect {...chip} className={running ? paint.accentLine : paint.strongLine} strokeWidth={running ? 2 : 1} />
            <g transform={`translate(20 ${HEIGHT / 2})`}>
              {running ? <path d={disc(0, 0, 5)} className={`${paint.accentFill} ${styles.pulse}`} /> : null}
              {running ? <path d={disc(0, 0, 5)} className={paint.accentFill} /> : null}
              {failed ? <path d={`${disc(0, 0, 5)}M-7 7L7 -7`} className={paint.inkLine} strokeWidth={1.5} /> : null}
              {!running && !failed ? <path d={disc(0, 0, 5)} className={`${paint.inkLine} ${paint.medium}`} /> : null}
            </g>
            <text x={36} y={HEIGHT / 2 + 6} className={`${running || failed ? paint.label : paint.note} ${paint.large}`}>{name}</text>
          </g>
        );
      })}
    </g>
  );
}

export const agentFleet: SceneDefinition = {
  code: "27.FLT",
  title: "Agent fleet",
  metaStart: `${RUNNING.length} of ${agents.length} running`,
  metaEnd: `${FAILED.length} failed`,
  Drawing,
};
