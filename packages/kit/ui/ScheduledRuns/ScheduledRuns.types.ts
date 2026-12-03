import type { ComponentPropsWithoutRef, Ref } from "react";
import type { ListViewEmpty, ListViewSize } from "../ListView/ListView.types";

/** active waits for its next run; running is in progress now; paused has no next run until resumed. */
export type ScheduledRunState = "active" | "running" | "paused";

/** How the last run ended. */
export type ScheduledRunResult = "done" | "failed" | "skipped";

export interface ScheduledRunLast {
  result: ScheduledRunResult;
  /** Epoch ms when the last run ended. */
  at: number;
}

export interface ScheduledRun {
  id: string;
  name: string;
  /** The schedule in plain words, e.g. "Weekdays at 9:00". The kit shows it as given; it does not parse cron. */
  schedule: string;
  state: ScheduledRunState;
  /** Epoch ms of the next run. Shown on active rows only; a paused or running row shows none. */
  nextRunAt?: number;
  lastRun?: ScheduledRunLast;
}

/** Root attributes the kit sets itself. */
type ScheduledRunsOwnedKeys = "children" | "title" | "onPause";

/** `ref`, `className` and other attributes land on the root kit Card (`<article>`). */
export interface ScheduledRunsProps extends Omit<ComponentPropsWithoutRef<"article">, ScheduledRunsOwnedKeys> {
  runs: ScheduledRun[];
  /**
   * Epoch ms the relative times count from. Leave it out and the list keeps its own clock. Either way,
   * times show only after the list mounts in the browser, so server and client render the same markup.
   */
  now?: number;
  /** (id) => void. The row Switch turned off. With onResume, every row gets a Switch (on = on schedule). */
  onPause?: (id: string) => void;
  /** (id) => void. The row Switch turned on. */
  onResume?: (id: string) => void;
  /** (id) => void. Each row gets a Run now icon Button, shown on row hover and focus (always on touch). */
  onRunNow?: (id: string) => void;
  /** () => void. The Card header gets a New schedule Button. */
  onCreate?: () => void;
  /** Card title and list name. Default: KitLabels scheduledRuns ("Scheduled runs"). */
  label?: string;
  /** ListView row size. Default sm. */
  size?: ListViewSize;
  /** What the list shows with no runs. */
  empty?: ListViewEmpty;
  className?: string;
  ref?: Ref<HTMLElement>;
}
