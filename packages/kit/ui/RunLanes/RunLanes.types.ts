import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

/** done, running and failed are started work; pending is planned; waiting needs a person. */
export type RunLanesTaskStatus = "done" | "running" | "failed" | "pending" | "waiting";

/** task: a card. gate: an approval diamond. start and end: the run's first and last mark. */
export type RunLanesTaskKind = "task" | "gate" | "start" | "end";

export interface RunLanesAgent {
  id: string;
  name: string;
  /** One line under the name, like "Splits the work". */
  role?: string;
  /** Bare 16 Lucide icon before the lane name. Default Bot. Ignored for a person. */
  icon?: KitIcon;
  /** Set for a person (like You): the lane shows a kit Avatar instead of the icon. */
  person?: { src?: string; initials?: string };
}

export interface RunLanesTask {
  id: string;
  /** The lane it sits in. */
  agentId: string;
  title: string;
  kind?: RunLanesTaskKind;
  status: RunLanesTaskStatus;
  /** One or two sentences in the popover. */
  description?: string;
  /** Shown as given, like "14s" or "1m 22s". */
  duration?: string;
  /** Ids of the tasks this one hands to. Each draws an elbow connector; the column comes from these links. */
  next?: string[];
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type RunLanesOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface RunLanesProps extends Omit<ComponentPropsWithoutRef<"section">, RunLanesOwnedKeys> {
  /** One lane each, top to bottom. */
  agents: RunLanesAgent[];
  tasks: RunLanesTask[];
  /** Controlled open task (its popover). null for none. */
  selectedTaskId?: string | null;
  /** (taskId | null) => void. A card or gate opens its popover; Escape or a click outside closes it. */
  onSelectTask?: (taskId: string | null) => void;
  /** (taskId) => void. Approve in a waiting task's or gate's popover. */
  onApprove?: (taskId: string) => void;
  /** (taskId) => void. Reject in a waiting task's or gate's popover. */
  onReject?: (taskId: string) => void;
  /** Lane headers and card shapes as Skeletons. */
  loading?: boolean;
  /** Names the section (a visually hidden h2). Default "Run lanes". */
  title?: string;
  ref?: Ref<HTMLElement>;
}
