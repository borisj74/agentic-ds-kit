import type { SceneDefinition } from "./scene.types";
import { box, SCENE_HEIGHT } from "./geometry";
import paint from "./paint.module.css";
import styles from "./DecisionTree.module.css";

const OPTIONS = [
  { name: "refund", outcomes: ["full", "partial"] },
  { name: "replace", outcomes: ["same item", "upgrade"] },
  { name: "escalate", outcomes: ["to support"] },
  { name: "wait", outcomes: ["1 week"] },
];
const CHOSEN = "partial";
const ROW = SCENE_HEIGHT / OPTIONS.flatMap(({ outcomes }) => outcomes).length;
const HEIGHT = 36;
const MIDDLE = SCENE_HEIGHT / 2;
/** Left edge and width of the three columns, and the lines between them. */
const [ROOT, OPTION, OUTCOME] = [{ x: 0, w: 88 }, { x: 128, w: 112 }, { x: 280, w: 152 }];
const [FIRST_SPINE, SECOND_SPINE] = [108, 260];

let row = 0;
const options = OPTIONS.map(({ name, outcomes }) => {
  const leaves = outcomes.map((leaf) => ({ name: leaf, y: ROW * (row++ + 0.5) }));
  return { name, leaves, y: (leaves[0].y + leaves[leaves.length - 1].y) / 2 };
});
const outcomes = options.flatMap(({ leaves, y }) => leaves.map((leaf) => ({ ...leaf, from: y })));
const chosen = outcomes.find(({ name }) => name === CHOSEN) ?? outcomes[0];

const toOption = (y: number) => `M${ROOT.x + ROOT.w} ${MIDDLE}H${FIRST_SPINE}V${y}H${OPTION.x}`;
const toOutcome = (from: number, y: number) => `M${OPTION.x + OPTION.w} ${from}H${SECOND_SPINE}V${y}H${OUTCOME.x}`;
const frame = ({ x, w }: typeof ROOT, y: number) => box(x + 0.5, y - HEIGHT / 2 + 0.5, w - 1, HEIGHT - 1);

const links = options.map(({ y }) => toOption(y)).join("") + outcomes.map(({ from, y }) => toOutcome(from, y)).join("");
const frames = options.map(({ y }) => frame(OPTION, y)).join("") + outcomes.map(({ y }) => frame(OUTCOME, y)).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={links} className={paint.strongLine} />
      <path d={frames} className={paint.strongLine} />
      <path d={box(ROOT.x, MIDDLE - HEIGHT / 2, ROOT.w, HEIGHT)} className={paint.inkFill} />
      <text x={ROOT.w / 2} y={MIDDLE + 6} textAnchor="middle" className={`${paint.label} ${paint.large} ${styles.onFill}`}>decide</text>
      {options.map(({ name, y }) => (
        <text key={name} x={OPTION.x + 12} y={y + 6} className={`${y === chosen.from ? paint.label : paint.note} ${paint.large}`}>{name}</text>
      ))}
      {outcomes.map(({ name, y }) => (
        <text key={name} x={OUTCOME.x + 12} y={y + 6} className={`${paint.note} ${paint.large}`}>{name}</text>
      ))}
      <path d={toOption(chosen.from)} pathLength={1} className={`${paint.accentLine} ${styles.first}`} strokeWidth={3} />
      <path d={frame(OPTION, chosen.from)} className={`${paint.accentLine} ${styles.option}`} strokeWidth={2} />
      <path d={toOutcome(chosen.from, chosen.y)} pathLength={1} className={`${paint.accentLine} ${styles.second}`} strokeWidth={3} />
      <g transform={`translate(${OUTCOME.x} ${chosen.y})`}>
        <g className={styles.outcome}>
          <path d={box(0, -HEIGHT / 2, OUTCOME.w, HEIGHT)} className={paint.accentFill} />
          <text x={12} y={6} className={`${paint.label} ${paint.large} ${styles.onFill}`}>{chosen.name}</text>
        </g>
      </g>
    </g>
  );
}

export const decisionTree: SceneDefinition = {
  code: "25.DEC",
  title: "Late delivery",
  metaStart: `${OPTIONS.length} options`,
  metaEnd: "Partial refund",
  Drawing,
};
