import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

export type KbdSize = "sm" | "md";

/** Native kbd attributes the kit sets itself. */
type KbdOwnedKeys = "children";

/** `ref`, `className` and other native attributes land on the root `<kbd>`. */
export interface KbdProps extends Omit<ComponentPropsWithoutRef<"kbd">, KbdOwnedKeys> {
  children: ReactNode;
  /** md (default) 24px for shortcuts beside actions; sm 20px, quieter, for inline hints in compact UI. */
  size?: KbdSize;
  ref?: Ref<HTMLElement>;
}
