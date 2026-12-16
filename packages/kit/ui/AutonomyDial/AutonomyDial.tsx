"use client";

import { useId } from "react";
import { Check, Gauge, LoaderCircle, Lock } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { SegmentedControl } from "../SegmentedControl";
import { cx } from "../shared/cx";
import type { AutonomyDialProps, AutonomyStop } from "./AutonomyDial.types";
import styles from "./AutonomyDial.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { AutonomyDialProps, AutonomyStop } from "./AutonomyDial.types";

export const AUTONOMY_STOPS: AutonomyStop[] = [
  { id: "ask", label: "Ask always", icon: "Hand", description: "Asks before every tool call. Nothing happens without your OK." },
  {
    id: "risk",
    label: "Ask on high risk",
    icon: "Shield",
    description: "Acts on reads and small edits. Asks before deploys, deletes, spend, or anything outside the repo.",
  },
  { id: "tell", label: "Act and tell me", icon: "Bell", description: "Acts on everything it is allowed to do, then posts a summary. Undo from the trail." },
  { id: "run", label: "Act until I stop", icon: "Play", description: "Runs to the end without pausing. Press Esc or Stop any time." },
];

/** How far an agent may go without asking: a scale of named stops on a kit SegmentedControl, the current stop's promise below. */
export function AutonomyDial({
  label = "Autonomy",
  value = "risk",
  onValueChange,
  options = AUTONOMY_STOPS,
  defaultValue = "risk",
  appliesTo,
  disabled = false,
  disabledReason,
  saving = false,
  savedAt,
  size = "md",
  surface = "card",
  layout = "default",
  className,
  ref,
  ...rest
}: AutonomyDialProps) {
  const labelId = useId();
  const descriptionId = useId();
  const index = Math.max(0, options.findIndex((option) => option.id === value));
  const current = options[index];

  const isDefault = current?.id === defaultValue;
  const note = saving ? (
    <>
      <LoaderCircle size={12} strokeWidth={ICON_STROKE} className={cx(styles.spin, styles.metaIcon)} aria-hidden="true" />
      Saving…
    </>
  ) : disabled && disabledReason ? (
    <>
      <Lock size={12} strokeWidth={ICON_STROKE} className={styles.metaIcon} aria-hidden="true" />
      {disabledReason}
    </>
  ) : savedAt ? (
    <>
      <Check size={12} strokeWidth={ICON_STROKE} className={styles.metaIcon} aria-hidden="true" />
      Saved {savedAt}
    </>
  ) : null;
  // A lock reason stands alone on the meta line; Default joins Saved or Saving.
  const showDefault = isDefault && !(disabled && disabledReason && !saving);
  const compact = layout === "compact";

  if (compact) {
    return (
      <section {...rest} {...nisthaAttr("autonomydial", rest)} ref={ref} className={cx(styles.dial, styles[size], styles.flush, styles.compact, className)} aria-labelledby={labelId}>
        <h3 id={labelId} className={styles.srOnly}>
          {label}
        </h3>
        <SegmentedControl
          className={styles.control}
          size={size}
          ariaLabel={label}
          value={current?.id}
          disabled={disabled}
          describedBy={descriptionId}
          onChange={(next) => onValueChange?.(next)}
          items={options.map((option) => ({ value: option.id, label: option.label, icon: option.id === current?.id ? "Check" : undefined }))}
        />
        {current ? (
          <p id={descriptionId} key={current.id} className={cx(styles.promise, styles.compactDescription)} aria-live="polite">
            {current.description}
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section {...rest} {...nisthaAttr("autonomydial", rest)} ref={ref} className={cx(styles.dial, styles[size], surface === "flush" && styles.flush, className)} aria-labelledby={labelId}>
      <header className={styles.header}>
        <span className={styles.title}>
          <Gauge size={16} strokeWidth={ICON_STROKE} className={styles.icon} aria-hidden="true" />
          <h3 id={labelId} className={styles.label}>
            {label}
          </h3>
        </span>
        {appliesTo ? <span className={styles.applies}>{appliesTo}</span> : null}
      </header>

      <div className={styles.scale}>
        <span className={styles.endStart} aria-hidden="true">
          More oversight
        </span>
        <span className={styles.endEnd} aria-hidden="true">
          More autonomy
        </span>
        <SegmentedControl
          className={styles.control}
          size={size}
          fullWidth
          ariaLabel={label}
          value={current?.id}
          disabled={disabled}
          describedBy={descriptionId}
          onChange={(next) => onValueChange?.(next)}
          items={options.map((option) => ({ value: option.id, label: option.label }))}
        />
      </div>

      {current ? (
        <div id={descriptionId} key={current.id} className={styles.promise} aria-live="polite">
          <p className={styles.description}>{current.description}</p>
          {showDefault || note ? (
            <p className={styles.meta}>
              {showDefault ? <span>Default</span> : null}
              {showDefault && note ? <span aria-hidden="true">·</span> : null}
              {note ? <span className={styles.note}>{note}</span> : null}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
