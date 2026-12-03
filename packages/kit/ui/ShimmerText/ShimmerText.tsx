import type { CSSProperties } from "react";
import type { ShimmerTextProps, ShimmerTextSpeed } from "./ShimmerText.types";
import { cx } from "../shared/cx";
import styles from "./ShimmerText.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { ShimmerTextProps, ShimmerTextSize, ShimmerTextSpeed } from "./ShimmerText.types";

const NAMED_SPEED_FACTORS: Record<Exclude<ShimmerTextSpeed, number>, number> = {
  slow: 6,
  normal: 4,
  fast: 3,
};

function getDurationFactor(speed: ShimmerTextSpeed): number {
  if (typeof speed === "number") return speed;
  return NAMED_SPEED_FACTORS[speed];
}

export function ShimmerText({
  children,
  size = "md",
  speed = "normal",
  className,
  ref,
  style,
  ...rest
}: ShimmerTextProps) {
  const text = String(children);
  const characters = Array.from(text);
  const phaseSpan = Math.max(characters.length - 1, 1);
  const cssVars = {
    "--shimmer-duration-factor": getDurationFactor(speed),
    ...style,
  } as CSSProperties;

  return (
    <span
      {...rest} {...nisthaAttr("shimmertext", rest)}
      ref={ref}
      className={cx(styles.root, styles[size], className)}
      style={cssVars}
    >
      <span className={styles.srOnly}>{text}</span>
      <span className={styles.content} aria-hidden="true">
        {characters.map((character, index) => (
          <span
            className={styles.character}
            style={{ "--shimmer-phase": 1 - index / phaseSpan } as CSSProperties}
            key={`${character}-${index}`}
          >
            {character}
            <span className={styles.glint}>{character}</span>
          </span>
        ))}
      </span>
    </span>
  );
}
