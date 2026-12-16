import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

export type SegmentedControlSize = "sm" | "md";

export interface SegmentedControlItem {
  value: string;
  label: string;
  /** Optional leading icon. Omit it for a text-only segment. */
  icon?: KitIcon;
  disabled?: boolean;
  /** Optional short hint in a kit Tooltip, shown on hover and on keyboard focus. The label stays the name. */
  tooltip?: string;
}

/** Native div attributes the kit sets itself (or replaces with its own prop). */
type SegmentedControlOwnedKeys = "children" | "onChange" | "defaultValue" | "role" | "aria-label" | "aria-disabled";

/**
 * `ref`, `className` and other native attributes land on the root `role="radiogroup"`.
 * Each segment is a `role="radio"` button. One segment is tabbable; arrows move the rest.
 */
export interface SegmentedControlProps
  extends Omit<ComponentPropsWithoutRef<"div">, SegmentedControlOwnedKeys> {
  items: SegmentedControlItem[];
  /** Names the group for assistive tech. The segments have no separate field legend. */
  ariaLabel: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  size?: SegmentedControlSize;
  /** Stretch the track to its container and split it into equal segments, e.g. a filter above a list pane. Default false. */
  fullWidth?: boolean;
  /** Locks every segment. */
  disabled?: boolean;
  /** Id(s) for aria-describedby on the radiogroup. Field passes its hint or error id. */
  describedBy?: string;
  ref?: Ref<HTMLDivElement>;
}
