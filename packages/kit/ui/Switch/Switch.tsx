"use client";

import { useId, useState } from "react";
import type { SwitchProps } from "./Switch.types";
import { cx } from "../shared/cx";
import styles from "./Switch.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { SwitchProps, SwitchSize } from "./Switch.types";

/**
 * The canvas for this component is at tempo/designs/design-system/selection-controls/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset
 * declaration stay consistent.
 */
export function Switch({
  id,
  label,
  ariaLabel,
  size = "md",
  disabled = false,
  checked,
  defaultChecked = false,
  onChange,
  describedBy,
  className,
  ref,
  ...rest
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const isControlled = typeof checked === "boolean";
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const isChecked = isControlled ? checked : uncontrolled;
  const [jelly, setJelly] = useState(false);

  function toggle() {
    if (disabled) return;
    const next = !isChecked;
    if (!isControlled) setUncontrolled(next);
    onChange?.(next);
    if (jelly) {
      setJelly(false);
      requestAnimationFrame(() => setJelly(true));
      return;
    }
    setJelly(true);
  }

  return (
    <div {...nisthaAttr("switch")}
      className={cx(styles.switch, styles[size], label && styles.labeled, className)}
      data-disabled={disabled || undefined}
    >
      {label ? (
        <label className={styles.label} htmlFor={switchId}>
          {label}
        </label>
      ) : null}
      <button
        {...rest}
        ref={ref}
        type="button"
        role="switch"
        id={switchId}
        className={styles.control}
        aria-checked={isChecked}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={describedBy}
        disabled={disabled}
        data-jelly={jelly || undefined}
        onClick={toggle}
        onAnimationEnd={() => setJelly(false)}
      >
        <span className={styles.thumb} aria-hidden />
      </button>
    </div>
  );
}

/** Field passes aria-required here when it is `required`: the named element takes it. */
Switch.fieldRequired = true;
