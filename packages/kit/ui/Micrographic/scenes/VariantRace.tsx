import type { SceneDefinition } from "./scene.types";
import { box, fix, SCENE_HEIGHT, SCENE_WIDTH, seeded, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./VariantRace.module.css";

/** The first is the control. */
const VARIANTS = ["A", "B", "C", "D", "E"];
const [LEFT, GOAL] = [48, 368];
const ROW = SCENE_HEIGHT / VARIANTS.length;
const CHECK = 4;
const random = seeded(96);

const speeds = VARIANTS.map((_, i) => 0.55 + 0.45 * random(i + 1800));
const best = Math.max(...speeds);
const racers = VARIANTS.map((name, i) => {
  const lift = (speeds[i] / speeds[0] - 1) * 100;
  return {
    name,
    y: fix(ROW * (i + 0.5) + 10),
    share: speeds[i] / best,
    leads: speeds[i] === best,
    note: i ? `${lift < 0 ? "−" : "+"}${Math.abs(lift).toFixed(1)}% vs control` : "control",
  };
});

const tracks = racers.map(({ y }) => box(LEFT, y - 8, GOAL - LEFT, 16)).join("");
const flag = times(SCENE_HEIGHT / CHECK, (i) => box(GOAL + (i % 2) * CHECK, i * CHECK, CHECK, CHECK)).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={tracks} className={`${paint.inkFill} ${paint.faint}`} />
      {racers.map(({ name, y, share, leads, note }) => (
        <g key={name}>
          <path
            d={leads ? box(0, y - 16, 32, 32) : box(0.5, y - 15.5, 31, 31)}
            className={leads ? `${paint.accentFill} ${styles.leader}` : paint.strongLine}
          />
          <text x={16} y={y + 6} textAnchor="middle" className={`${paint.label} ${paint.large} ${leads ? styles.onAccent : ""}`}>{name}</text>
          <text x={LEFT} y={y - 16} className={`${leads ? paint.label : paint.note} ${paint.large}`}>{note}</text>
          <g transform={`translate(${LEFT} ${y})`}>
            <path d={box(0, -8, (GOAL - LEFT) * share, 16)} className={`${leads ? paint.accentFill : paint.inkFill} ${styles.bar}`} />
          </g>
          <text x={SCENE_WIDTH} y={y + 6} textAnchor="end" className={`${paint.label} ${paint.large}`}>{`${Math.round(share * 100)}%`}</text>
        </g>
      ))}
      <path d={flag} className={paint.inkFill} />
    </g>
  );
}

export const variantRace: SceneDefinition = {
  code: "16.RCE",
  title: "Variant race",
  metaStart: "Checkout copy",
  metaEnd: "Day 9 of 14",
  Drawing,
};
