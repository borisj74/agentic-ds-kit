import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

/** Native div attributes the kit sets itself on the root (or replaces with its own prop). */
type CollapsibleOwnedKeys = "children";

/** `ref`, `className` and other native attributes go to the root `<div>`. */
export interface CollapsibleProps extends Omit<ComponentPropsWithoutRef<"div">, CollapsibleOwnedKeys> {
  /** Title. The whole header row is the toggle button and this is its name. */
  trigger: string;
  children: ReactNode;
  /** One-line summary at the end of the header row, such as the hidden values. Describes the toggle; not part of its name. */
  meta?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  ref?: Ref<HTMLDivElement>;
}
