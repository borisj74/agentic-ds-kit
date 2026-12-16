import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

export interface AutonomyStop {
  id: string;
  label: string;
  description: string;
  /** @deprecated Not rendered since the track polish. Kept so existing options still type-check. */
  icon?: KitIcon;
}

/** Native div attributes the kit sets itself (or replaces with its own prop). */
type AutonomyDialOwnedKeys = "children" | "onChange" | "defaultValue";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AutonomyDialProps extends Omit<ComponentPropsWithoutRef<"section">, AutonomyDialOwnedKeys> {
  /** Default "Autonomy". */
  label?: string;
  /** Selected stop id. Default "risk". */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Ordered from more oversight to more autonomy. Default: ask · risk · tell · run. */
  options?: AutonomyStop[];
  /** The stop marked "Default" on the meta line. Default "risk". */
  defaultValue?: string;
  /** Shown as is next to the label, e.g. "Research agent · acme/ledger". */
  appliesTo?: string;
  disabled?: boolean;
  /** Shown with a lock on the meta line when disabled, e.g. "Set by workspace policy". */
  disabledReason?: string;
  /** Saving a new stop: the meta line shows a spinner and "Saving…". */
  saving?: boolean;
  /** When the current stop was last saved, e.g. "14:01". The meta line reads "Saved 14:01". */
  savedAt?: string;
  size?: "sm" | "md";
  /** "card" (default) has its own frame. "flush" drops border, background and padding, for use inside another framed container (Collapsible, Card). */
  surface?: "card" | "flush";
  /**
   * "default" (the dial as before). "compact" (opt-in) is for a card header: no "Autonomy" label (it stays
   * the group's accessible name), no applies-to, no More oversight / More autonomy ends and no meta line;
   * the stops sit in one row with a check on the active stop, the description as one caption line under
   * them, and the stops stack one per row when the nearest container is under 40rem. It has no container of
   * its own, so it can size to its content inside a flex row.
   */
  layout?: "default" | "compact";
  ref?: Ref<HTMLElement>;
}
