import type { SceneDefinition } from "./scene.types";
import { box, disc, SCENE_HEIGHT } from "./geometry";
import paint from "./paint.module.css";
import styles from "./AgentTree.module.css";

const PITCH = 64;
const [WIDTH, HEIGHT] = [208, 44];
const [HUB, SPINE] = [168, 180];
const MIDDLE = SCENE_HEIGHT / 2;

/** One row each, top to bottom; true sits under the agent above it. */
const nested = [false, false, false, true, false];
const agents = nested.map((inside, i) => ({
  name: `agent-${String(i + 1).padStart(2, "0")}`,
  inside,
  x: inside ? 224 : 196,
  y: MIDDLE + PITCH * (i - (nested.length - 1) / 2),
  parent: nested.lastIndexOf(false, i),
}));
// The last agent is the one still running.
const running = agents[agents.length - 1];
const done = agents.slice(0, -1);

const link = ({ inside, parent, x, y }: (typeof agents)[number]) =>
  inside ? `M210 ${agents[parent].y + HEIGHT / 2}V${y}H${x}` : `M${SPINE} ${MIDDLE}V${y}H${x}`;
const frame = ({ x, y }: (typeof agents)[number]) => box(x, y - HEIGHT / 2, WIDTH, HEIGHT);

const links = `M${HUB} ${MIDDLE}H${SPINE}` + done.map(link).join("");
const frames = box(0.5, MIDDLE - HEIGHT / 2, HUB - 0.5, HEIGHT) + done.map(frame).join("");
const bars = done.map(({ x, y }) => `M${x} ${y + HEIGHT / 2 - 1}h${WIDTH}`).join("");
const dots = disc(12, MIDDLE, 4) + done.map(({ x, y }) => disc(x + 12, y, 4)).join("");
const route = `M${HUB} ${MIDDLE}H${SPINE}V${running.y}H${running.x}`;

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={links} className={paint.strongLine} />
      <path d={frames} className={paint.strongLine} />
      <path d={bars} className={paint.inkLine} strokeWidth={2} />
      <path d={dots} className={paint.inkFill} />
      <path d={route} className={`${paint.accentLine} ${paint.medium}`} />
      <path d={route} pathLength={1} className={`${paint.accentLine} ${styles.signal}`} strokeWidth={3} />
      <path d={frame(running)} className={paint.accentLine} />
      <g transform={`translate(${running.x} ${running.y + HEIGHT / 2 - 2})`}>
        <path d={`M0 0H${WIDTH}`} className={`${paint.accentLine} ${styles.progress}`} strokeWidth={4} />
      </g>
      <g transform={`translate(${running.x + 12} ${running.y})`}>
        <path d={disc(0, 0, 4)} className={`${paint.accentFill} ${styles.pulse}`} />
        <path d={disc(0, 0, 4)} className={paint.accentFill} />
      </g>
      <text x={24} y={MIDDLE + 6} className={`${paint.label} ${paint.large}`}>orchestrator</text>
      {agents.map((agent) => (
        <g key={agent.name}>
          <text x={agent.x + 24} y={agent.y + 6} className={`${paint.label} ${paint.large}`}>{agent.name}</text>
          <text x={agent.x + WIDTH - 8} y={agent.y + 6} textAnchor="end" className={`${paint.note} ${paint.large}`}>
            {agent === running ? "running" : "done"}
          </text>
        </g>
      ))}
    </g>
  );
}

export const agentTree: SceneDefinition = {
  code: "04.TRE",
  title: "Agent tree",
  metaStart: "Refund review",
  metaEnd: "1 running",
  Drawing,
};
