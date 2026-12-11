"use client";

import { useId } from "react";
import { CircleX, Cpu, LoaderCircle } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { DropdownMenu } from "../DropdownMenu";
import type { DropdownMenuGroup } from "../DropdownMenu/DropdownMenu.types";
import { cx } from "../shared/cx";
import type { ModelPickerProps, PickerModel } from "./ModelPicker.types";
import styles from "./ModelPicker.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { ModelPickerProps, PickerModel } from "./ModelPicker.types";

const COST_WORDS: Record<string, string> = { $: "Low", $$: "Standard", $$$: "High" };

/** Cost tier as a word: "$" marks become Low, Standard or High; any other text shows as given. */
function costWord(costTier: string | undefined): string | undefined {
  if (!costTier) return undefined;
  return COST_WORDS[costTier.trim()] ?? costTier;
}

function groupsOf(models: PickerModel[], value: string | undefined): DropdownMenuGroup[] {
  const order: string[] = [];
  const byVendor = new Map<string, PickerModel[]>();
  for (const model of models) {
    const key = model.vendor ?? "";
    if (!byVendor.has(key)) {
      byVendor.set(key, []);
      order.push(key);
    }
    byVendor.get(key)?.push(model);
  }
  return order.map((vendor) => ({
    heading: vendor || undefined,
    items: (byVendor.get(vendor) ?? []).map((model) => {
      // Context window and cost tier are plain text at the end of the description, not the
      // shortcut slot: that slot draws key chips and announces them as aria-keyshortcuts.
      const description = [
        model.recommended ? "Recommended" : "",
        model.disabled ? model.disabledReason : model.description,
        model.contextWindow,
        costWord(model.costTier),
      ]
        .filter(Boolean)
        .join(" · ");
      return {
        id: model.id,
        label: model.name,
        description: description || undefined,
        selected: model.id === value,
        disabled: model.disabled,
        icon: model.disabled ? "Lock" : undefined,
      };
    }),
  }));
}

/** Choose which model an agent or chat uses: grouped by vendor, with context window, cost tier and kept-visible disabled models. Built on kit DropdownMenu. */
export function ModelPicker({
  models,
  value,
  onValueChange,
  label = "Model",
  hideLabel = false,
  size = "md",
  appearance = "outline",
  loading = false,
  error,
  onRetry,
  emptyText = "Your workspace has no models enabled. Ask an admin to turn one on.",
  className,
  ref,
  ...rest
}: ModelPickerProps) {
  const id = useId();
  const noteId = useId();
  const current = models.find((model) => model.id === value);
  const empty = !loading && models.length === 0;
  const ghost = appearance === "ghost";
  const trigger = loading
    ? "Loading models…"
    : empty
      ? "No model"
      : current
        ? ghost
          ? current.name
          : [current.name, costWord(current.costTier), current.tagline].filter(Boolean).join(" · ")
        : "Choose a model";

  return (
    <div {...rest} {...nisthaAttr("modelpicker", rest)} ref={ref} className={cx(styles.picker, styles[size], className)}>
      <label htmlFor={id} className={cx(styles.label, hideLabel && styles.srOnly)}>
        {label}
      </label>
      <DropdownMenu
        id={id}
        className={styles.menu}
        triggerStyle={ghost ? "button" : "field"}
        appearance={ghost ? "ghost" : undefined}
        mode={ghost ? "neutral" : undefined}
        size={size}
        trigger={trigger}
        iconStart={
          loading ? (
            <LoaderCircle size={16} strokeWidth={ICON_STROKE} className={styles.spin} aria-hidden="true" />
          ) : ghost ? undefined : (
            <Cpu size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          )
        }
        iconEnd={ghost ? "ChevronDown" : undefined}
        disabled={loading || empty}
        describedBy={error || empty ? noteId : undefined}
        groups={groupsOf(models, value)}
        onSelect={(next) => onValueChange?.(next)}
      />
      {error ? (
        <p id={noteId} className={styles.error} role="alert">
          <CircleX size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className={styles.errorText}>{error}</span>
          {onRetry ? (
            <button type="button" className={styles.retry} onClick={onRetry}>
              Retry
            </button>
          ) : null}
        </p>
      ) : empty ? (
        <p id={noteId} className={styles.hint}>
          {emptyText}
        </p>
      ) : null}
    </div>
  );
}
