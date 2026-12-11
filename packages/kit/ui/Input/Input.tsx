"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { Select } from "../Select";
import type { InputAffix, InputProps } from "./Input.types";
import { cx } from "../shared/cx";
import { writeClipboard } from "../shared/clipboard";
import { useKitLabels } from "../shared/labels";
import { mergeRefs } from "../shared/mergeRefs";
import controlStyles from "../shared/controls.module.css";
import styles from "./Input.module.css";
import { nisthaAttr } from "../shared/inspect";

export type {
  InputProps,
  InputSize,
  InputType,
  InputAction,
  InputActionButton,
  InputAffix,
  InputAffixSide,
} from "./Input.types";

const ICON_PX = { sm: 14, md: 16, lg: 18 } as const;
const COPIED_MS = 1200;

const warned = new Set<string>();

function warnOnce(message: string) {
  if (process.env.NODE_ENV === "production" || warned.has(message)) return;
  warned.add(message);
  console.warn(`[agentic-ds-kit] Input: ${message}`);
}

/**
 * The canvas for this component is at tempo/designs/design-system/text-inputs/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset
 * declaration stay consistent.
 */
export function Input({
  id,
  type = "text",
  size = "md",
  placeholder,
  disabled = false,
  error = false,
  defaultValue,
  value,
  onChange,
  name,
  start,
  end,
  iconStart,
  iconEnd,
  demo,
  describedBy,
  ariaLabel,
  action,
  affix,
  passwordToggle = false,
  className,
  ref,
  ...rest
}: InputProps) {
  const labels = useKitLabels();
  const iconPx = ICON_PX[size];
  const innerRef = useRef<HTMLInputElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  // The action owns the end edge, so an end affix gives way to it.
  const affixStart: InputAffix | undefined = affix?.side === "start" ? affix : undefined;
  const affixEnd: InputAffix | undefined = affix?.side === "end" && !action ? affix : undefined;
  if (affix?.side === "end" && action) warnOnce("action and affix side=\"end\" share the end edge; the action wins.");

  const toggle = passwordToggle && type === "password";
  if (toggle && iconEnd) warnOnce("passwordToggle takes the end icon slot; iconEnd is skipped.");
  const joined = Boolean(action || affix);

  async function copyValue() {
    try {
      await writeClipboard(value ?? innerRef.current?.value ?? "");
      setCopied(true);
    } catch {
      /* clipboard blocked: leave the button as is */
    }
  }

  const renderAffix = (item: InputAffix) => (
    <span className={styles.segment} data-side={item.side}>
      <Select
        id={`${id}-affix`}
        size={size}
        ariaLabel={item.ariaLabel}
        options={item.options}
        value={item.value}
        defaultValue={item.defaultValue}
        onChange={item.onChange ? (next) => item.onChange?.(next as string) : undefined}
        name={item.name}
        disabled={disabled}
        error={error}
      />
    </span>
  );

  const shell = (
    <div
      {...(joined ? null : nisthaAttr("input"))}
      className={cx(
        controlStyles.control,
        size === "sm" ? controlStyles.controlSm : size === "lg" ? controlStyles.controlLg : controlStyles.controlMd,
        error && controlStyles.controlError,
        styles.shell,
        joined && styles.joinedShell,
        joined ? undefined : className,
      )}
      data-disabled={disabled || undefined}
      data-demo={disabled ? undefined : demo}
      data-join-start={affixStart ? "" : undefined}
      data-join-end={action || affixEnd ? "" : undefined}
    >
      <LucideByName name={iconStart} size={iconPx} className={styles.icon} />
      {start ? (
        <span className={styles.slot} aria-hidden>
          {start}
        </span>
      ) : null}
      <input
        {...rest}
        ref={mergeRefs(innerRef, ref)}
        id={id}
        name={name}
        type={toggle && revealed ? "text" : type}
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={(event) => onChange?.(event.target.value)}
        aria-invalid={error || undefined}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        className={styles.native}
      />
      {end ? (
        <span className={styles.slot} aria-hidden>
          {end}
        </span>
      ) : null}
      {toggle ? (
        <button
          type="button"
          className={styles.reveal}
          aria-label={labels.showPassword}
          aria-pressed={revealed}
          aria-controls={id}
          disabled={disabled}
          // A pointer press keeps focus and the caret in the field; keyboard focus stays on the toggle.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setRevealed((shown) => !shown)}
        >
          {revealed ? (
            <EyeOff size={iconPx} strokeWidth={ICON_STROKE} color="currentColor" aria-hidden />
          ) : (
            <Eye size={iconPx} strokeWidth={ICON_STROKE} color="currentColor" aria-hidden />
          )}
        </button>
      ) : (
        <LucideByName name={iconEnd} size={iconPx} className={styles.icon} />
      )}
    </div>
  );

  if (!joined) return shell;

  return (
    <div {...nisthaAttr("input")} className={cx(styles.group, className)}>
      {affixStart ? renderAffix(affixStart) : null}
      {shell}
      {affixEnd ? renderAffix(affixEnd) : null}
      {action ? (
        <span className={styles.segment} data-side="end">
          {action === "copy" ? (
            <Button
              appearance="outline"
              mode="neutral"
              size={size}
              iconStart={copied ? "Check" : "Copy"}
              disabled={disabled}
              onClick={copyValue}
            >
              {copied ? labels.copied : labels.copy}
            </Button>
          ) : (
            <Button
              appearance="outline"
              mode="neutral"
              size={size}
              iconStart={action.icon}
              loading={action.loading}
              disabled={disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}
          {action === "copy" ? (
            <span className={styles.srOnly} aria-live="polite">
              {copied ? labels.copied : ""}
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}

/** Field passes aria-required here when it is `required`: the named element takes it. */
Input.fieldRequired = true;
