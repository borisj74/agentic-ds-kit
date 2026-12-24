import type { SceneDefinition } from "./scene.types";
import { arc, disc, polar, polyline, SCENE_HEIGHT, SCENE_WIDTH, seeded, TAU, times, type Point } from "./geometry";
import paint from "./paint.module.css";
import styles from "./AgentOrbits.module.css";

const AGENTS = 10;
const ORBITS = 4;
const PHASE = 0.66;
const HUB = 16;
const random = seeded(35);

const radius = (orbit: number) => 52 + (orbit * 104) / (ORBITS - 1);
const spoke = (angle: number, to: Point) => polyline([polar(HUB, angle), to]);

/** One agent on each orbit first, then the rest mostly on the outer two. */
const orbits = times(AGENTS, (i) => {
  if (i < ORBITS) return ORBITS - 1 - i;
  return i % 3 ? ORBITS - 1 - (i % 2) : Math.floor(random(i + 3400) * ORBITS);
});

const agents = orbits.map((orbit, i) => {
  const mates = orbits.filter((other) => other === orbit).length;
  const place = orbits.slice(0, i).filter((other) => other === orbit).length;
  const angle =
    TAU * ((place + 0.5 * random(i + 3420)) / mates + random(orbit + 3440) + PHASE * (1 + 0.25 * (ORBITS - 1 - orbit)));
  return { angle, orbit, at: polar(radius(orbit), angle) };
});

const TRACKED = Math.floor(random(3401) * 3);
const tracked = agents[TRACKED];
const others = agents.filter((_, i) => i !== TRACKED);

const rings = times(ORBITS, (orbit) => disc(0, 0, radius(orbit))).join("");
const spokes = others.map(({ angle, at }) => spoke(angle, at)).join("");
const dots = others.map(({ at: [x, y] }) => disc(x, y, 6)).join("");
const trail = (from: number, to: number) => arc(radius(tracked.orbit), tracked.angle - from, tracked.angle - to);

function Drawing() {
  return (
    <g className={styles.scene}>
      <g transform={`translate(${SCENE_WIDTH / 2} ${SCENE_HEIGHT / 2})`}>
        <path d={rings} className={paint.strongLine} />
        <path d={spokes} className={`${paint.inkLine} ${paint.soft}`} />
        <path d={dots} className={paint.inkFill} />
        <g className={styles.tracked}>
          <path d={trail(1.2, 0.8)} className={`${paint.accentLine} ${paint.soft}`} strokeWidth={4} />
          <path d={trail(0.8, 0.4)} className={`${paint.accentLine} ${paint.medium}`} strokeWidth={4} />
          <path d={trail(0.4, 0)} className={paint.accentLine} strokeWidth={4} />
          <path d={spoke(tracked.angle, tracked.at)} className={paint.accentLine} />
          <path d={disc(tracked.at[0], tracked.at[1], 8)} className={paint.accentFill} />
        </g>
        <path d={disc(0, 0, HUB)} className={paint.inkLine} />
        <path d={disc(0, 0, 10)} className={paint.inkFill} />
      </g>
      <text x={0} y={12} className={paint.label}>{`agent-${String(TRACKED + 1).padStart(2, "0")}`}</text>
      <text x={SCENE_WIDTH} y={12} textAnchor="end" className={paint.note}>{`orbit ${tracked.orbit + 1}`}</text>
    </g>
  );
}

export const agentOrbits: SceneDefinition = {
  code: "32.ORB",
  title: "Agent orbits",
  metaStart: `${AGENTS} agents // ${ORBITS} orbits`,
  metaEnd: `Tracking ${String(TRACKED + 1).padStart(2, "0")}`,
  Drawing,
};
