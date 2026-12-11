"use client";

import type { TextareaProps } from "./Textarea.types";
import { cx } from "../shared/cx";
import styles from "./Textarea.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { TextareaProps, TextareaSize } from "./Textarea.types";

const SIZE_CLASS = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
} as const;

export function Textarea({
  id,
  size = "md",
  rows,
  placeholder,
  disabled = false,
  error = false,
  defaultValue,
  value,
  onChange,
  name,
  demo,
  describedBy,
  bare = false,
  className,
  ref,
  ...rest
}: TextareaProps) {
  return (
    <textarea
      {...rest} {...nisthaAttr("textarea", rest)}
      ref={ref}
      id={id}
      name={name}
      rows={rows}
      placeholder={placeholder}
      disabled={disabled}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onChange={(event) => onChange?.(event.target.value)}
      aria-invalid={error || undefined}
      aria-describedby={describedBy}
      data-demo={disabled ? undefined : demo}
      className={cx(styles.textarea, SIZE_CLASS[size], error && styles.error, bare && styles.bare, className)}
    />
  );
}

/** Field passes aria-required here when it is `required`: the named element takes it. */
Textarea.fieldRequired = true;
