import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { disc, SCENE_HEIGHT, SCENE_WIDTH, seeded } from "./geometry";
import paint from "./paint.module.css";
import styles from "./StepChain.module.css";

const STEPS = ["Read brief", "Plan the work", "Search docs", "Draft changes", "Run tests", "Open pull request"];
const NOW = STEPS.indexOf("Draft changes");
const ROW = SCENE_HEIGHT / STEPS.length;
const X = 18;
const random = seeded(26);

const steps = STEPS.map((name, i) => ({
  name,
  y: ROW * (i + 0.5),
  time: i < NOW ? `${(0.4 + random(i + 2120) * 6).toFixed(1)} min` : ["now", "next"][i - NOW] ?? "later",
}));
const links = (from: number, to: number) => steps.slice(from, to).map(({ y }) => `M${X} ${y + 18}V${y + ROW - 18}`).join("");

function Drawing() {
  return (
    <g className={styles.scene}>
      <path d={links(0, NOW)} className={paint.inkLine} strokeWidth={2} />
      <path d={links(NOW, STEPS.length - 1)} className={paint.strongLine} strokeWidth={2} />
      <path d={links(NOW, NOW + 1)} pathLength={1} className={`${paint.accentLine} ${styles.link}`} strokeWidth={4} />
      {steps.map(({ name, y, time }, i) => (
        <g key={name}>
          <g transform={`translate(${X} ${y})`} style={{ "--turn": i } as CSSProperties}>
            {i < NOW ? <path d={disc(0, 0, 16)} className={`${paint.inkFill} ${styles.done}`} /> : null}
            {i > NOW ? <path d={disc(0, 0, 15.5)} className={`${paint.inkLine} ${paint.deep}`} /> : null}
            {i === NOW ? (
              <>
                <path d={disc(0, 0, 15)} className={`${paint.accentFill} ${styles.pulse}`} />
                <path d={disc(0, 0, 15)} className={paint.groundFill} />
                <path d={disc(0, 0, 15)} className={paint.accentLine} strokeWidth={3} />
              </>
            ) : null}
          </g>
          <text
            x={X}
            y={y + 6}
            textAnchor="middle"
            className={`${i > NOW ? paint.note : paint.label} ${paint.large} ${i < NOW ? styles.onDone : ""}`}
          >
            {i + 1}
          </text>
          <text x={52} y={y + 6} className={`${i > NOW ? paint.note : paint.label} ${paint.large}`}>{name}</text>
          <text x={SCENE_WIDTH} y={y + 6} textAnchor="end" className={`${i === NOW ? paint.label : paint.note} ${paint.large}`}>{time}</text>
        </g>
      ))}
    </g>
  );
}

export const stepChain: SceneDefinition = {
  code: "19.STP",
  title: "Step chain",
  metaStart: "Change request",
  metaEnd: `${STEPS.length} steps`,
  Drawing,
};
