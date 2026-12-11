import type { ButtonGroupProps } from "./ButtonGroup.types";
import { cx } from "../shared/cx";
import styles from "./ButtonGroup.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { ButtonGroupProps } from "./ButtonGroup.types";

/**
 * The canvas for this component is at tempo/designs/design-system/buttons/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset declaration stay consistent.
 */
export function ButtonGroup({ children, ariaLabel, className, ref, ...rest }: ButtonGroupProps) {
  return (
    <div {...rest} {...nisthaAttr("buttongroup", rest)} ref={ref} className={cx(styles.group, className)} role="group" aria-label={ariaLabel}>
      {children}
    </div>
  );
}
