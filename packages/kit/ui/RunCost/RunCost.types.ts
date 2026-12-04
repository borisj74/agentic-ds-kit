import type { ComponentPropsWithoutRef, Ref } from "react";

/** Set by the caller. near-cap shows Raise cap; paused shows Raise cap and Resume; done has no actions. */
export type RunCostStatus = "running" | "near-cap" | "paused" | "done";

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type RunCostOwnedKeys = "children" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface RunCostProps extends Omit<ComponentPropsWithoutRef<"section">, RunCostOwnedKeys> {
  /** Spent so far, in unit (or currency). Not a percent. */
  spent: number;
  /** The run's spend cap. The track runs from 0 to cap. */
  cap: number;
  /** Percent of cap where the run pauses: the tick on the track. Default 80. Change it to move the tick. */
  pauseAt?: number;
  /** Word after the amounts. Default "credits". Ignored when currency is set. */
  unit?: string;
  /** ISO 4217 code, e.g. "USD": amounts show as money. */
  currency?: string;
  /** Default "running". */
  status?: RunCostStatus;
  /** Raise cap (outline neutral sm), shown near cap and when paused. Pass the new cap back. */
  onRaiseCap?: () => void;
  /** Pause (ghost neutral sm), shown while running and near cap. */
  onPause?: () => void;
  /** Resume (ghost neutral sm), shown when paused. */
  onResume?: () => void;
  ref?: Ref<HTMLElement>;
}
