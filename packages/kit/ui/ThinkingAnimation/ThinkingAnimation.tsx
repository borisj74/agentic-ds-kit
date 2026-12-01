import type { ThinkingAnimationProps } from "./ThinkingAnimation.types";
import { cx } from "../shared/cx";
import styles from "./ThinkingAnimation.module.css";
import { nisthaAttr } from "../shared/inspect";
import { ShimmerText } from "../ShimmerText";

export type { ThinkingAnimationProps, ThinkingAnimationSize } from "./ThinkingAnimation.types";

export function ThinkingAnimation({
  label = "Thinking",
  size = "md",
  showLabel = true,
  className,
  ref,
  ...rest
}: ThinkingAnimationProps) {
  return (
    <span
      {...rest} {...nisthaAttr("thinkinganimation", rest)}
      ref={ref}
      className={cx(styles.root, styles[size], className)}
      role="status"
      aria-label={label}
      aria-live="polite"
    >
      <span className={styles.dots} aria-hidden="true">
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </span>
      {showLabel ? (
        <span className={styles.label} aria-hidden="true">
          {/* The label shimmers slowly while the wait lasts (kit ShimmerText); still under reduced motion. */}
          <ShimmerText speed="slow" className={styles.shimmer}>
            {label}
          </ShimmerText>
        </span>
      ) : null}
    </span>
  );
}
