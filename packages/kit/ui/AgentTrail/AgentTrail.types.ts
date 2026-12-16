import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

export type AgentTrailStepStatus = "done" | "running" | "approval" | "pending" | "failed";

/** rail: steps on a connecting line, the status word under each label. list: plain rows, the time (done) or the status word on the right. */
export type AgentTrailVariant = "rail" | "list";

export interface AgentTrailStep {
  id: string;
  label: string;
  status: AgentTrailStepStatus;
  /** Time a finished step took, e.g. "4.1s". Shown for done and failed steps. */
  duration?: string;
  /** Live timer for the running or approval step, e.g. "0:18". */
  timer?: string;
  /** Detail under the label, e.g. the tool call "write_file src/middleware/auth.ts". */
  sublabel?: string;
  /**
   * Rail only: shown on screen in place of the status word, e.g. "Passed on retry · failed once".
   * Screen readers still hear the status word first. Default: the status word.
   */
  statusLabel?: string;
  /**
   * Rail only: content that opens in place under the step, outside its select button, e.g. the
   * step's kit ToolCallCard. Ignored by variant="list". Default: none.
   */
  detail?: ReactNode;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AgentTrailOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AgentTrailProps extends Omit<ComponentPropsWithoutRef<"section">, AgentTrailOwnedKeys> {
  /** The task, e.g. "Implement login rate limit". */
  title: string;
  steps: AgentTrailStep[];
  /** Lucide icon before the title. */
  icon?: KitIcon;
  /** Small neutral tag after the title, e.g. a branch or "example". */
  tag?: string;
  /** Override the "3/5" counter. Default: position of the first unfinished step over the step count. */
  progress?: { current: number; total: number };
  /** Selected step. Shown with aria-pressed on its button. */
  selectedStepId?: string | null;
  /** Makes each step a button. Selecting the selected step again passes null. */
  onSelectStep?: (id: string | null) => void;
  /** Default "rail". "list": no connecting line or status line; each row shows the done time or the status word on the right, and the counter reads "2 of 4". */
  variant?: AgentTrailVariant;
  /** Default true. false hides the h3 title and the counter; the section is then named by aria-label={title}. For a trail that sits under a heading of its own, like CitedAnswer's web search trail. */
  header?: boolean;
  ref?: Ref<HTMLElement>;
}
