"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Minus } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import type { CheckboxProps } from "./Checkbox.types";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import styles from "./Checkbox.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { CheckboxProps, CheckboxSize } from "./Checkbox.types";

const ICON_SIZE = { sm: 12, md: 12, lg: 16 } as const;

/**
 * The canvas for this component is at tempo/designs/design-system/selection-controls/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset
 * declaration stay consistent.
 */
export function Checkbox({
  id,
  label,
  ariaLabel,
  size = "md",
  disabled = false,
  error = false,
  checked,
  defaultChecked = false,
  indeterminate = false,
  onChange,
  name,
  describedBy,
  className,
  ref,
  ...rest
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const setInputRef = useMemo(() => mergeRefs(inputRef, ref), [ref]);
  const isControlled = typeof checked === "boolean";
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const isChecked = isControlled ? checked : uncontrolledChecked;
  const iconPx = ICON_SIZE[size];

  useEffect(() => {
    const el = inputRef.current;
    if (el) el.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);

  return (
    <label {...nisthaAttr("checkbox")}
      className={cx(styles.label, styles[size], className)}
      htmlFor={id}
      data-disabled={disabled || undefined}
      data-error={error || undefined}
    >
      <input
        {...rest}
        ref={setInputRef}
        className={styles.input}
        type="checkbox"
        id={id}
        name={name}
        disabled={disabled}
        checked={isControlled ? checked : undefined}
        defaultChecked={isControlled ? undefined : defaultChecked}
        onChange={(event) => {
          if (!isControlled) setUncontrolledChecked(event.target.checked);
          onChange?.(event.target.checked);
        }}
        aria-label={label ? undefined : ariaLabel}
        aria-invalid={error || undefined}
        aria-describedby={describedBy}
        aria-checked={indeterminate ? "mixed" : undefined}
      />
      <span className={styles.box} aria-hidden>
        {indeterminate ? (
          <Minus className={styles.icon} size={iconPx} strokeWidth={ICON_STROKE} color="currentColor" />
        ) : isChecked ? (
          <Check className={styles.icon} size={iconPx} strokeWidth={ICON_STROKE} color="currentColor" />
        ) : null}
      </span>
      {label ? <span className={styles.text}>{label}</span> : null}
    </label>
  );
}

/** Field passes aria-required here when it is `required`: the named element takes it. */
Checkbox.fieldRequired = true;
