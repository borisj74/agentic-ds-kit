import type { CSSProperties } from "react";
import type { SceneDefinition } from "./scene.types";
import { fix, SCENE_WIDTH, times } from "./geometry";
import paint from "./paint.module.css";
import styles from "./VerifyOtp.module.css";

const ENTERED = ["6", "5", "2"];
/** Left edge of the six slots, in two threes. */
const SLOTS = [0, 68, 136, 236, 304, 372];
const [WIDTH, HEIGHT] = [60, 72];
const TOP = 104;
const [SECONDS, LIFE] = [264, 600];
const TICKS = 31;
const spent = Math.round(TICKS * (1 - SECONDS / LIFE));
const tick = (i: number) => fix(1 + (i * (SCENE_WIDTH - 2)) / (TICKS - 1));
const expired = times(spent, (i) => `M${tick(i)} 224v20`).join("");
const clock = `${Math.floor(SECONDS / 60)}:${String(SECONDS % 60).padStart(2, "0")}`;
const slot = { x: 1, y: 1, width: WIDTH - 2, height: HEIGHT - 2, rx: 8 };

function Drawing() {
  return (
    <g className={styles.scene}>
      <text x={0} y={80} className={`${paint.label} ${paint.large}`}>enter the code</text>
      <text x={SCENE_WIDTH} y={80} textAnchor="end" className={`${paint.note} ${paint.large}`}>{`${ENTERED.length} of ${SLOTS.length}`}</text>
      {SLOTS.map((x, i) => (
        <g key={x} transform={`translate(${x} ${TOP})`} style={{ "--turn": i } as CSSProperties}>
          <rect {...slot} className={i === ENTERED.length ? paint.accentLine : paint.strongLine} strokeWidth={2} />
          {i === ENTERED.length ? <path d={`M${WIDTH / 2} 20V52`} className={`${paint.accentLine} ${styles.caret}`} strokeWidth={3} /> : null}
          {ENTERED[i] ? (
            <g className={styles.digit}>
              <rect width={WIDTH} height={HEIGHT} rx={8} className={paint.inkFill} />
              <text x={WIDTH / 2} y={HEIGHT / 2 + 11} textAnchor="middle" className={`${paint.figure} ${styles.onFill}`}>{ENTERED[i]}</text>
            </g>
          ) : null}
        </g>
      ))}
      <path d={`M208 ${TOP + HEIGHT / 2}h16`} className={paint.inkLine} strokeWidth={2} />
      <path d={expired} className={paint.strongLine} strokeWidth={2} />
      {times(TICKS - spent, (i) => (
        <g key={i} style={{ "--turn": i } as CSSProperties}>
          <path d={`M${tick(i + spent)} 224v20`} className={`${paint.inkLine} ${styles.tick}`} strokeWidth={2} />
        </g>
      ))}
      <text x={0} y={276} className={`${paint.note} ${paint.large}`}>expires in</text>
      <text x={SCENE_WIDTH} y={276} textAnchor="end" className={`${paint.label} ${paint.large}`}>{clock}</text>
    </g>
  );
}

export const verifyOtp: SceneDefinition = {
  code: "28.OTP",
  title: "Verify sign in",
  metaStart: "SMS code",
  metaEnd: `${SLOTS.length - ENTERED.length} left`,
  Drawing,
};
