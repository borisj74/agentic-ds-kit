import type { ComponentPropsWithoutRef, Ref } from "react";

export type ExperimentStatus = "draft" | "running" | "concluded" | "stopped";

export interface ExperimentVariant {
  id: string;
  /** e.g. "Checkout v2" */
  label: string;
  /** Share of traffic in percent, e.g. 50. */
  traffic: number;
  /**
   * Formatted metric value that starts with the number, e.g. "4.6%". Its leading number sizes the bar and
   * gives the lift against the control. Omit before the experiment starts ("–").
   */
  value?: string;
  /** Concluded with this variant ahead at the target confidence. */
  isWinner?: boolean;
  /** Ahead while running (not yet significant). */
  isLeading?: boolean;
}

/** Native article attributes the kit sets itself (or replaces with its own prop). */
type ExperimentCardOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<article>`. */
export interface ExperimentCardProps extends Omit<ComponentPropsWithoutRef<"article">, ExperimentCardOwnedKeys> {
  /** e.g. "Checkout button copy" */
  name: string;
  /** e.g. "Conversion rate" */
  metricLabel: string;
  status: ExperimentStatus;
  /** The first variant is the control: it reads "control" and every other lift is measured against it. */
  variants: ExperimentVariant[];
  /** After the metric label in the meta line, e.g. "02–16 Nov", "Not started". */
  dates?: string;
  /** e.g. "84% sure B is better · needs 95%, about 4 days" */
  confidenceNote?: string;
  /** 0 to 1. Draws the confidence bar with a mark at 95%; left out, only the note shows. */
  confidence?: number;
  onView?: () => void;
  /** Ship the winner. Confirms with a kit AlertDialog first. The one solid primary. */
  onShip?: (variantId: string) => void;
  /** Stop a running experiment. Confirms with a kit AlertDialog first. */
  onStop?: () => void;
  /** Start a draft. */
  onStart?: () => void;
  /** Edit a draft. */
  onEdit?: () => void;
  /** Extend a concluded experiment that has no winner. */
  onExtend?: () => void;
  extendLabel?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  ref?: Ref<HTMLElement>;
}
