"use client";

import { useState } from "react";
import { DropdownMenu } from "../DropdownMenu";
import type { SelectProps } from "./Select.types";
import { nisthaAttr } from "../shared/inspect";

export type { SelectProps, SelectOption, SelectSize, SelectItemCheck, SelectValueDisplay } from "./Select.types";

function optionId(value: string): string {
  return value === "" ? "__empty" : value;
}

function asList(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  if (Array.isArray(value)) return value;
  return [value];
}

function initialValue(
  multiple: boolean,
  placeholder: string | undefined,
  defaultValue: string | string[] | undefined,
  first: string | undefined,
): string | string[] {
  if (defaultValue !== undefined) return defaultValue;
  if (multiple) return [];
  if (placeholder) return "";
  return first ?? "";
}

export function Select({
  id,
  size = "md",
  options,
  disabled = false,
  error = false,
  multiple = false,
  itemCheck = "check",
  maxVisible,
  valueDisplay = "text",
  searchable = false,
  placeholder,
  defaultValue,
  value: valueProp,
  onChange,
  name,
  ariaLabel,
  describedBy,
  className,
  ref,
  ...rest
}: SelectProps) {
  const [uncontrolled, setUncontrolled] = useState<string | string[]>(() =>
    initialValue(multiple, placeholder, defaultValue, options[0]?.value),
  );
  const isControlled = valueProp !== undefined;
  const raw = isControlled ? valueProp : uncontrolled;
  const values = asList(raw);
  const selectedOptions = options.filter((option) => values.includes(option.value));
  const overflow =
    multiple && maxVisible !== undefined && selectedOptions.length > maxVisible
      ? selectedOptions.length - maxVisible
      : 0;
  const shown = overflow > 0 ? selectedOptions.slice(0, maxVisible) : selectedOptions;
  const trigger =
    shown.length > 0 ? shown.map((option) => option.label).join(", ") : placeholder || "Select";
  const muted = selectedOptions.length === 0;
  const useCheckbox = multiple && itemCheck === "checkbox";
  const showTags = multiple && valueDisplay === "tags";
  // Single value only: the picked option's icon, avatar or dot leads the trigger label.
  const picked = !multiple ? selectedOptions[0] : undefined;
  const leading =
    picked && (picked.avatar || picked.dot || picked.icon)
      ? { avatar: picked.avatar, dot: picked.dot, icon: picked.icon }
      : undefined;

  function emit(next: string | string[]) {
    if (!isControlled) setUncontrolled(next);
    onChange?.(next);
  }

  return (
    <>
      {name ? (
        <input type="hidden" name={name} value={multiple ? values.join(",") : (values[0] ?? "")} />
      ) : null}
      <DropdownMenu
        {...nisthaAttr("select")}
        className={className}
        triggerRef={ref}
        triggerProps={rest}
        id={id}
        triggerStyle="field"
        trigger={trigger}
        triggerMuted={muted}
        triggerBadge={overflow > 0 ? `+${overflow}` : undefined}
        triggerLeading={leading}
        triggerTags={
          showTags
            ? shown.map((option) => ({
                id: optionId(option.value),
                label: option.label,
                // Tag avatars are named by the label; presence, shape and custom initials stay on the rows.
                avatar: option.avatar ? { name: option.label, src: option.avatar.src } : undefined,
                dot: option.dot,
              }))
            : undefined
        }
        onTriggerTagRemove={(tagId) => {
          emit(values.filter((value) => optionId(value) !== tagId));
        }}
        iconEnd="ChevronsUpDown"
        size={size}
        disabled={disabled}
        error={error}
        describedBy={describedBy}
        ariaLabel={ariaLabel}
        closeOnSelect={!multiple}
        searchable={searchable}
        groups={[
          {
            items: options.map((option) => ({
              id: optionId(option.value),
              label: option.label,
              icon: option.icon,
              avatar: option.avatar,
              dot: option.dot,
              description: option.description,
              selected: values.includes(option.value),
              checkbox: useCheckbox || undefined,
            })),
          },
        ]}
        onSelect={(next) => {
          const match = options.find((option) => optionId(option.value) === next);
          if (!match) return;
          if (multiple) {
            const has = values.includes(match.value);
            emit(has ? values.filter((value) => value !== match.value) : [...values, match.value]);
            return;
          }
          emit(match.value);
        }}
      />
    </>
  );
}
