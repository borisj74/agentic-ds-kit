import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

/** done and failed are checkpoints you can rewind to. stopped: the step was cut short by a rewind. */
export type AgentCheckpointStatus = "done" | "running" | "failed" | "stopped" | "pending";

export interface AgentCheckpoint {
  id: string;
  label: string;
  status: AgentCheckpointStatus;
  /** Time a finished step took, e.g. "0:24". */
  duration?: string;
  /** Live timer for the running step, e.g. "0:09". */
  timer?: string;
  /** Detail under the label in mono, e.g. the tool call "write_file digest.md". */
  sublabel?: string;
}

export interface AgentCheckpointAttempt {
  id: string;
  /** Id of the step in an earlier attempt this attempt started from. Left out on the first attempt. */
  branchFrom?: string;
  /** Only this attempt's own steps; the steps up to branchFrom come from the attempt it branched from. */
  steps: AgentCheckpoint[];
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AgentCheckpointsOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AgentCheckpointsProps extends Omit<ComponentPropsWithoutRef<"section">, AgentCheckpointsOwnedKeys> {
  /** The task, e.g. "Weekly invoice digest". */
  title: string;
  /** Lucide icon before the title. */
  icon?: KitIcon;
  /** Small neutral mono tag after the title. */
  tag?: string;
  /** Every attempt in start order. The first has no branchFrom. */
  attempts: AgentCheckpointAttempt[];
  /** Controlled: index (0-based) of the attempt in front. */
  attempt?: number;
  /** Uncontrolled first attempt in front. Default: the last one. */
  defaultAttempt?: number;
  /** (index) => void when the pager switches attempts. */
  onAttemptChange?: (index: number) => void;
  /** (stepId) => void after the person confirms Rewind on a done or failed step. Add an attempt with branchFrom = stepId. Left out, no Rewind shows. */
  onRewind?: (stepId: string) => void;
  ref?: Ref<HTMLElement>;
}
