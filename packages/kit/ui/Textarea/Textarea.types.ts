import type { ComponentPropsWithoutRef, Ref } from "react";

export type TextareaSize = "sm" | "md" | "lg";

/** Native textarea attributes the kit sets itself (or replaces with its own prop). */
type TextareaOwnedKeys = "children" | "onChange" | "aria-invalid" | "aria-describedby";

/** The `<textarea>` is both the root and the native control: `ref`, `className` and other attributes all land on it. */
export interface TextareaProps extends Omit<ComponentPropsWithoutRef<"textarea">, TextareaOwnedKeys> {
  id: string;
  size?: TextareaSize;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  name?: string;
  demo?: "hover" | "focus";
  describedBy?: string;
  /**
   * No border, fill, padding, radius or resize handle: for a textarea that sits inside a host surface
   * that draws the edge and the focus ring (like ChatComposer's sheet). Default false.
   */
  bare?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}
