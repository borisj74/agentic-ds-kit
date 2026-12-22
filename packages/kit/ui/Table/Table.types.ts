import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { CellAction } from "../Cell/Cell.types";
import type { SortValue } from "../shared/sort";

export type TableSize = "sm" | "md" | "lg";
export type TableAlign = "start" | "end";
export type TableState = "loading" | "empty" | "error";
export type TableSortValue = SortValue;
export type TableRow = Record<string, string | number | ReactNode>;
export type TableRowAction = CellAction;
/**
 * highlight tints one row a person should look at first; danger tints each row with a problem its own
 * words already name, like a failed sign-in; default is every other row.
 */
export type TableRowTone = "default" | "highlight" | "danger";
/** none: rows read by spacing, for short lists inside a Card. */
export type TableRowDividers = "default" | "none";
/** none: no line under the header row, so the header sits flat with the rows. Row lines are rowDividers. */
export type TableHeaderDivider = "default" | "none";

export interface TableColumn {
  key: string;
  header: string;
  align?: TableAlign;
  numeric?: boolean;
  emphasis?: boolean;
  /**
   * Opt-in: the column fits its content instead of keeping the 12rem minimum (--layout-metrics-min)
   * text columns get, for short values like a date or a status Badge in a narrow card. Default false.
   */
  compact?: boolean;
  /** The header becomes a sort button: ascending, descending, then off. Local state only. */
  sortable?: boolean;
  /** Value to sort this column by, e.g. the number behind "$1,200.00" or the Date behind "Nov 12". */
  sortValue?: (row: TableRow) => TableSortValue;
}

/** A body group: rows with the same id sit under one full-width header row. */
export interface TableGroup {
  id: string;
  /** The header's words, like "Today · Thursday 20 November". */
  label: string;
  /** Short text at the header's end, like "11 events". */
  meta?: string;
}

export interface TableFooter {
  label: string;
  value: string | number;
}

/** Root attributes the kit sets itself. `aria-label` is honoured when there is no `caption`. */
type TableOwnedKeys = "children" | "role" | "tabIndex" | "aria-labelledby" | "aria-busy";

/** `ref`, `className` and other attributes land on the scrollable region `<div>` that wraps the `<table>`. */
export interface TableProps extends Omit<ComponentPropsWithoutRef<"div">, TableOwnedKeys> {
  columns: TableColumn[];
  rows: TableRow[];
  caption?: string;
  size?: TableSize;
  emptyLabel?: string;
  footer?: TableFooter;
  /** The header row stays in view while the body scrolls. Give the Table a height so it scrolls. */
  stickyHeader?: boolean;
  /** One row menu in a last 56px column, named "Actions for <first cell>". */
  rowActions?: (row: TableRow, index: number) => TableRowAction[];
  /**
   * How rowActions render: menu (one ellipsis menu, default), icons (icon-only ghost Buttons, each named
   * by its ariaLabel; up to 3) or buttons (small labelled Buttons in an auto-width column; up to 3, never
   * solid or primary). In buttons, ariaLabel is the Button's accessible name and label stays visible.
   */
  rowActionsAs?: "menu" | "icons" | "buttons";
  /** loading: header plus skeleton rows. empty: Empty with emptyLabel. error: LoadError with errorMessage. */
  state?: TableState;
  /** state="error": what failed, e.g. "Couldn’t load invoices." */
  errorMessage?: string;
  /** state="error": shows the Try again Button. */
  onRetry?: () => void;
  /** Opt-in: below 480px each row stacks into two lines. First column and last number on top, the rest below. */
  stack?: boolean;
  /** Each row links here from its first cell. With stack, the whole stacked row is the link target. */
  rowHref?: (row: TableRow, index: number) => string;
  /**
   * highlight tints the row (status info subtle) and edges it (status info border). danger tints it
   * (status danger subtle). Say why in the row's own text.
   */
  rowTone?: (row: TableRow, index: number) => TableRowTone;
  /** none drops the lines between body rows (header and footer lines stay) and rounds the hover tint. */
  rowDividers?: TableRowDividers;
  /** none drops the line under the header row; body row lines stay (rowDividers controls those). */
  headerDivider?: TableHeaderDivider;
  /**
   * (row, index) => { id, label, meta? }. A full-width header row goes in before a row whose group id
   * differs from the row above it, so rows read in groups like days. Rows keep their order.
   */
  groupBy?: (row: TableRow, index: number) => TableGroup;
  /**
   * Open rows: each content renders in a full-width row under the row whose `id` value equals id, and
   * that row shares its tint. Pass one object, or an array to hold several rows open; the caller owns
   * the state and the control that opens each row (aria-expanded, aria-controls pointing at an id
   * inside content).
   */
  expanded?: { id: string; content: ReactNode } | Array<{ id: string; content: ReactNode }>;
  ref?: Ref<HTMLDivElement>;
}
