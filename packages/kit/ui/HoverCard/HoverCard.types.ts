import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

export type HoverCardPlacement = "top" | "bottom" | "left" | "right";

/** Native div attributes the kit sets itself on the floating card (or replaces with its own prop). */
type HoverCardOwnedKeys =
  | "children"
  | "content"
  | "style"
  | "aria-hidden"
  | "onPointerEnter"
  | "onPointerLeave";

/** `ref`, `className` and other native attributes go to the floating card (rendered only while open), not the trigger wrapper. */
export interface HoverCardProps extends Omit<ComponentPropsWithoutRef<"div">, HoverCardOwnedKeys> {
  /** The card body: a short read-only preview composed from kit pieces. No buttons, links or fields. */
  content: ReactNode;
  /** One focusable trigger. It gets aria-describedby pointing at a hidden copy of content. */
  children: ReactNode;
  /** Preferred side. Default "top". */
  placement?: HoverCardPlacement;
  /** Hover waits this many ms. Focus, Enter, Space and a tap show at once. Default 150. */
  delay?: number;
  /** Controlled visibility. */
  open?: boolean;
  /** Called whenever the card opens or closes, controlled or not. */
  onOpenChange?: (open: boolean) => void;
  /** No card; the trigger still renders. */
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
}
