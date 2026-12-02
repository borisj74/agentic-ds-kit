import type { KitIcon } from "../Button/lucideName";
import type { ComponentPropsWithoutRef, Ref } from "react";
import type { SelectOption } from "../Select/Select.types";

export type InputSize = "sm" | "md" | "lg";
export type InputType = "text" | "email" | "password" | "search";

/** A kit Button joined to the end of the field, the same height as the Input. */
export interface InputActionButton {
  /** Visible words on the Button, also its accessible name, like Apply. */
  label: string;
  icon?: KitIcon;
  onClick: () => void;
  loading?: boolean;
}

/** `"copy"` copies the field value and shows the `copied` label for a moment. */
export type InputAction = "copy" | InputActionButton;

export type InputAffixSide = "start" | "end";

/** A kit Select joined to one side of the field, like a phone country code. Not for currency. */
export interface InputAffix {
  side: InputAffixSide;
  /** Names the Select, like Country code. The Field label names the text input. */
  ariaLabel: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Form field name for the picked value. */
  name?: string;
}

/** Native input attributes the kit sets itself (or replaces with its own prop). */
type InputOwnedKeys =
  | "children"
  | "size"
  | "type"
  | "onChange"
  | "aria-invalid"
  | "aria-label"
  | "aria-describedby";

/** `ref` and other native attributes go to the `<input>`; `className` goes to the field shell. */
export interface InputProps extends Omit<ComponentPropsWithoutRef<"input">, InputOwnedKeys> {
  id: string;
  type?: InputType;
  size?: InputSize;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  name?: string;
  start?: string;
  end?: string;
  iconStart?: KitIcon;
  iconEnd?: KitIcon;
  demo?: "hover" | "focus";
  describedBy?: string;
  ariaLabel?: string;
  /** Joined kit Button at the end: `"copy"` or your own label and onClick. */
  action?: InputAction;
  /** Joined kit Select on one side. */
  affix?: InputAffix;
  /** With type="password": an eye button in the field that shows or hides the value. */
  passwordToggle?: boolean;
  ref?: Ref<HTMLInputElement>;
}
