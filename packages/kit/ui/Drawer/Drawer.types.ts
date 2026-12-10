import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { ModalCardTone } from "../ModalCard/ModalCard.types";

export type DrawerSide = "right" | "left" | "bottom" | "top";

export type DrawerSize = "sm" | "md" | "lg";

/** A grid breakpoint: "sm" is --grid-breakpoint-sm (40rem), "md" is --grid-breakpoint-md (64rem). */
export type DrawerFullScreenBelow = "sm" | "md";

/** Native div attributes the kit sets itself on the dialog panel (or replaces with its own prop). */
type DrawerOwnedKeys =
  | "children"
  | "title"
  | "role"
  | "tabIndex"
  | "aria-modal"
  | "aria-labelledby"
  | "aria-describedby";

/** `ref`, `className` and other native attributes go to the `role="dialog"` panel, not the portal or overlay. */
export interface DrawerProps extends Omit<ComponentPropsWithoutRef<"div">, DrawerOwnedKeys> {
  open: boolean;
  title: string;
  /**
   * Under the title. A string (the usual case) is the dialog's aria-describedby. Rich content, like a count
   * and a Button, renders as is; it is not read as the description.
   */
  description?: ReactNode;
  /** Short area name above the title, like "Billing · Invoices". */
  eyebrow?: string;
  /** Tone icon and status word before the eyebrow. Default neutral: no icon. */
  tone?: ModalCardTone;
  side?: DrawerSide;
  size?: DrawerSize;
  /**
   * Opt-in: below this grid breakpoint a left or right Drawer fills the screen (no inset, no radius)
   * instead of turning into the bottom sheet. For a dense panel such as a mapping table. Default: off.
   */
  fullScreenBelow?: DrawerFullScreenBelow;
  showClose?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Left side of the footer row: an Ask Button (outline neutral sm, MessageCircle) or a count. */
  footerStart?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}
