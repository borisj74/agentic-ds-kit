import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

export type ApprovalCardRisk = "low" | "medium" | "high";
export type ApprovalCardStatus = "pending" | "approved" | "denied" | "expired";
/**
 * default: the standalone card. compact: the waiting row inside AgentMonitor only. callout: the
 * caution box inside a WorkBoard waiting card only.
 */
export type ApprovalCardVariant = "default" | "compact" | "callout";

/** One line of a diff preview. */
export interface ApprovalCardDiffLine {
  type: "context" | "add" | "remove";
  text: string;
}

/** A shell command the agent wants to run. */
export interface ApprovalCardCommand {
  kind: "command";
  /** The exact command, shown after a `$` prompt. */
  command: string;
  /** Optional comment under the command, e.g. "applies 2 migrations · drops a column". */
  note?: string;
  /** Where it runs, e.g. "acme-demo / staging". */
  target?: string;
}

/** A file edit the agent wants to make. */
export interface ApprovalCardDiff {
  kind: "diff";
  /** File path shown in the preview header. */
  file: string;
  lines: ApprovalCardDiffLine[];
}

export type ApprovalCardAction = ApprovalCardCommand | ApprovalCardDiff;

/** One fact in words above the preview, e.g. { label: "Will do", value: "Email ap@northwind.com" }. */
export interface ApprovalCardFact {
  label: string;
  value: string;
}

/** Native article attributes the kit sets itself (or replaces with its own prop). */
type ApprovalCardOwnedKeys = "children" | "title" | "aria-labelledby" | "aria-describedby" | "onKeyDown";

/** `ref`, `className` and other native attributes land on the root `<article>`. */
export interface ApprovalCardProps extends Omit<ComponentPropsWithoutRef<"article">, ApprovalCardOwnedKeys> {
  /**
   * Default variant only: one short line above the title naming who asks and when, e.g. a status
   * mark and "Invoice reconciler · 10:41". Leave it out and the card starts at the title.
   */
  eyebrow?: ReactNode;
  /** The question, e.g. "Run database migration?". */
  title: string;
  description?: string;
  risk?: ApprovalCardRisk;
  /** Exactly what will run: a command or a diff. */
  action: ApprovalCardAction;
  /** What will happen and why the risk is what it is, in words, e.g. Will do / Why medium. A dl above the preview. */
  facts?: ApprovalCardFact[];
  status?: ApprovalCardStatus;
  /**
   * default: risk Badge, heading, facts, preview and full-size buttons.
   * compact: inside AgentMonitor only — one "waiting" row with the title, one line of copy, the
   * preview and small right-aligned Deny and Approve; the risk is read to screen readers, not shown.
   * callout: inside a WorkBoard waiting card only — a caution box with the title, the command in
   * mono without a prompt, and small Deny (Esc) and Approve (Check, ⌘⏎). No countdown or facts.
   */
  variant?: ApprovalCardVariant;
  /**
   * Compact only: seconds the agent has already waited for this OK. Shown as "waiting m:ss" and
   * counts up while pending. Leave it out to hide it. Not a deadline: that is countdownSec.
   */
  waitingSec?: number;
  /** Seconds until auto-deny. The card counts down and calls onExpire (or onDeny) at 0. */
  countdownSec?: number;
  onApprove?: () => void;
  onDeny?: () => void;
  /** Called when the countdown reaches 0. Falls back to onDeny. */
  onExpire?: () => void;
  /** Resolved row: who decided, e.g. "you". */
  resolvedBy?: string;
  /** Resolved row: when, e.g. "2s ago". */
  resolvedAt?: string;
  approveLabel?: string;
  denyLabel?: string;
  /**
   * solid (default): Approve is the view's one solid primary. outline: Approve is an outline neutral Button
   * with the same Check icon and keys, for a card shown inline on a page whose header already holds the one
   * solid primary (like a proposal opened under a queue row).
   */
  approveAppearance?: "solid" | "outline";
  ref?: Ref<HTMLElement>;
}
