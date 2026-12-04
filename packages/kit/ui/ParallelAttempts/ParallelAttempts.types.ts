import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

/** Set by the caller. Only a done attempt can be picked. Picked is not a status: it comes from picked / defaultPicked. */
export type ParallelAttemptStatus = "running" | "done" | "failed";

/** One model or approach working on the shared task. */
export interface ParallelAttempt {
  id: string;
  /** The model or approach name, e.g. "Opus 5.5" or "Rewrite from scratch". */
  label: string;
  /** Model id in mono under the label, e.g. "claude-opus-5-5". */
  model?: string;
  status: ParallelAttemptStatus;
  /** 0–100 while running, shown as text ("62%") beside the status. */
  progress?: number;
  /** Short result, clamped to three lines. */
  summary?: string;
  /** Formatted by the caller, e.g. "$0.42". */
  cost?: string;
  /** Formatted by the caller, e.g. "1:12". */
  duration?: string;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type ParallelAttemptsOwnedKeys = "children" | "aria-labelledby" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface ParallelAttemptsProps extends Omit<ComponentPropsWithoutRef<"section">, ParallelAttemptsOwnedKeys> {
  /** The shared task, e.g. "Summarise the Q3 churn report". The h3 that names the section. */
  title: string;
  /** Lucide icon before the title. */
  icon?: KitIcon;
  /** In display order, left to right. */
  attempts: ParallelAttempt[];
  /** Controlled id of the picked attempt; null for none. */
  picked?: string | null;
  /** Uncontrolled first pick. Default none. */
  defaultPicked?: string | null;
  /** (id) when "Use this one" is pressed, (null) on Undo. */
  onPick: (id: string | null) => void;
  /** (id) when Discard is pressed on a finished or failed attempt. Left out, no Discard shows. */
  onDiscard?: (id: string) => void;
  ref?: Ref<HTMLElement>;
}
