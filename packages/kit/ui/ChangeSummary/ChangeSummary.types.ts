import type { ComponentPropsWithoutRef, Ref } from "react";

export type ChangeDirection = "up" | "down" | "flat";
export type ChangeSentiment = "good" | "bad" | "neutral";

interface ChangeItemBase {
  id: string;
  /** e.g. "MRR" */
  label: string;
  /** Formatted value at the end, e.g. "$52.9K". Alone (no before, delta or direction) it is one figure, e.g. an estimate. */
  after: string;
  /** Whether this move is good for the business. Set per metric (churn down is good). Default neutral. */
  sentiment?: ChangeSentiment;
  /** One short reason under the values, e.g. "Annual offer brought 18 upgrades". A caption: no trailing period. */
  why?: string;
}

/** A move from before to after. */
interface ChangeItemMove {
  /** Formatted value at the start of the period, e.g. "$48.2K". */
  before: string;
  /** Formatted change, e.g. "+9.8%", "−5", "0 pts". */
  delta: string;
  direction: ChangeDirection;
}

/** One figure with no move: before, delta and direction are left out together. */
interface ChangeItemFigure {
  before?: never;
  delta?: never;
  direction?: never;
}

/** A metric that moved (before, delta and direction), or one figure (after alone). All three or none. */
export type ChangeItem = ChangeItemBase & (ChangeItemMove | ChangeItemFigure);

/** How rows are grouped. "sentiment" shows Better, Worse and Steady groups, each with a count. */
export type ChangeGroupBy = "sentiment";

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type ChangeSummaryOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface ChangeSummaryProps extends Omit<ComponentPropsWithoutRef<"section">, ChangeSummaryOwnedKeys> {
  /** Default "What moved". */
  title?: string;
  /** e.g. "Oct → Nov 2026" */
  period?: string;
  items: ChangeItem[];
  /** The headline sentence above the rows, e.g. "Growth came from upgrades; Starter churn doubled." With no items it stands alone (a quiet month). */
  summary?: string;
  /** "sentiment" groups rows into Better, Worse and Steady, each with a count. Default: one flat list. */
  groupBy?: ChangeGroupBy;
  /** An outline Button under the list. */
  onViewAll?: () => void;
  viewAllLabel?: string;
  /** Adds a neutral "Ask in Chat" Button with the MessageCircle icon beside View full report. */
  onAsk?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  /**
   * "list" (default): the card with one row per metric. "strip" (opt-in): no frame, for a band inside
   * another card (AgentPlan band): the title and period lead, then the metrics side by side (2 per row
   * under 40rem of its width), each its label, before → after and the Delta. No sentiment words on screen;
   * the Delta's tone still follows sentiment and the spoken line keeps the word. groupBy and the footer
   * actions apply to the list only.
   *
   * "compact" (opt-in): the framed card with a TrendingUp icon, the title and period in its head, then the
   * metrics as figures side by side with a rule between them (2 by 2 under 40rem of its width): the label,
   * the after value large, the Delta (plus "· worse" when the move is bad) and "from {before}". groupBy,
   * the summary sentence and the footer actions apply to the list only.
   */
  layout?: "list" | "strip" | "compact";
  ref?: Ref<HTMLElement>;
}
