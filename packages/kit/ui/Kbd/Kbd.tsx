import type { KbdProps } from "./Kbd.types";
import { cx } from "../shared/cx";
import styles from "./Kbd.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { KbdProps, KbdSize } from "./Kbd.types";

/** One keyboard key. Put several next to each other for a chord: ⌘ then K. */
export function Kbd({ children, size = "md", className, ref, ...rest }: KbdProps) {
  return (
    <kbd {...rest} {...nisthaAttr("kbd", rest)} ref={ref} className={cx(styles.kbd, size === "sm" && styles.sm, className)}>
      {children}
    </kbd>
  );
}
