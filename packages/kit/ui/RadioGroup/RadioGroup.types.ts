import type { ComponentPropsWithoutRef, Ref } from "react";
import type { BadgeTone } from "../Badge/Badge.types";
import type { AvatarShape } from "../Avatar/Avatar.types";
import type { KitIcon } from "../Button/lucideName";

export type RadioGroupSize = "sm" | "md" | "lg";
export type RadioGroupOrientation = "vertical" | "horizontal";
export type RadioGroupLayout = "list" | "card";

/** Leading kit Avatar on a card option. Use shape="square" with src for a brand or payment mark. */
export interface RadioGroupAvatar {
  src?: string;
  initials?: string;
  shape?: AvatarShape;
}

export interface RadioGroupOption {
  value: string;
  label: string;
  description?: string;
  /** layout="card" only. Decorative leading icon; the label names the option. */
  icon?: KitIcon;
  /** layout="card" only. Decorative leading kit Avatar named by `label`. Wins over `icon`. */
  avatar?: RadioGroupAvatar;
  badge?: string;
  badgeTone?: BadgeTone;
  disabled?: boolean;
}

/** Native fieldset attributes the kit sets itself (or replaces with its own prop). */
type RadioGroupOwnedKeys = "children" | "onChange" | "aria-invalid" | "aria-describedby";

/**
 * The group has no single native control, so `ref`, `className` and other attributes all land on the
 * root `<fieldset>`. Each radio's `name` comes from the `name` prop.
 */
export interface RadioGroupProps extends Omit<ComponentPropsWithoutRef<"fieldset">, RadioGroupOwnedKeys> {
  name: string;
  legend: string;
  hideLegend?: boolean;
  size?: RadioGroupSize;
  orientation?: RadioGroupOrientation;
  layout?: RadioGroupLayout;
  options: RadioGroupOption[];
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  error?: string;
  hint?: string;
  /** Extra id(s) for aria-describedby on the group (added after the hint or error). */
  describedBy?: string;
  ref?: Ref<HTMLFieldSetElement>;
}
