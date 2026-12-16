import type { ComponentPropsWithoutRef, Ref } from "react";

/** queued waits its turn; running streams output; done exited 0; failed exited non-zero; stopped was stopped by the person. */
export type TerminalCommandStatus = "queued" | "running" | "done" | "failed" | "stopped";

export interface TerminalCommand {
  id: string;
  /** The command as typed, e.g. "npm test". Shown in mono after the prompt and copied as is. */
  command: string;
  status: TerminalCommandStatus;
  /** Output lines so far, oldest first. Append to stream; the component never parses ANSI codes. */
  output?: readonly string[];
  /** Final duration, e.g. "4.2s". Shown when the command is not running (or has no startedAt). */
  duration?: string;
  /** Epoch ms. A running command ticks a live timer from it. */
  startedAt?: number;
  /** Exit code. Shown as "Exit N" on a failed command. */
  exitCode?: number;
  /** Working directory, shown before the prompt in muted mono, e.g. "~/app". */
  cwd?: string;
}

/** Native article attributes the component sets itself. */
type TerminalStreamOwnedKeys = "children" | "title";

export interface TerminalStreamProps extends Omit<ComponentPropsWithoutRef<"article">, TerminalStreamOwnedKeys> {
  /** One row per command, in run order. */
  commands: readonly TerminalCommand[];
  /** Output taller than this many lines folds behind "Show all N lines". Default 12. */
  foldAfter?: number;
  /** Open output scrolls inside past this height (a CSS length, or px as a number). Default: grows to fit. */
  maxHeight?: string | number;
  /** (id) => void. Shows Stop on running commands. Set the command to stopped when it ends. */
  onStop?: (id: string) => void;
  /** Prompt mark before each command. Default "$". Never copied. */
  prompt?: string;
  /** Card title and list name. Default KitLabels terminal ("Terminal"). */
  label?: string;
  ref?: Ref<HTMLElement>;
}
