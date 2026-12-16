import type { ComponentPropsWithoutRef, Ref } from "react";

export type PaginationSize = "sm" | "md";

/** Text beside the pager: none, "Page 2 of 10", or "26–50 of 240". */
export type PaginationStatus = "none" | "page" | "range";

/** "narrow" switches to the compact layout when the container is under 480px wide. */
export type PaginationCollapse = "never" | "narrow";

/** Native nav attributes the kit sets itself (or replaces with its own prop). */
type PaginationOwnedKeys = "children";

/** `ref`, `className` and other native attributes go to the `<nav>`. `aria-label` defaults to the `pagination` kit label. */
export interface PaginationProps extends Omit<ComponentPropsWithoutRef<"nav">, PaginationOwnedKeys> {
  page?: number;
  defaultPage?: number;
  pageCount: number;
  onPageChange?: (page: number) => void;
  showPages?: boolean;
  showLabels?: boolean;
  showPreviousNext?: boolean;
  size?: PaginationSize;
  /**
   * Narrow layout for small screens: icon-only Previous and Next around a "2 of 10" status.
   * Ignores showPages, showLabels, showFirstLast, status and the page-size picker.
   */
  compact?: boolean;
  /** Icon-only first and last page buttons outside Previous and Next. */
  showFirstLast?: boolean;
  /** Shows a kit Select of page sizes, e.g. [10, 25, 50]. Omit for no picker. */
  pageSizeOptions?: number[];
  /** The current page size. Controlled: the parent recomputes pageCount. */
  pageSize?: number;
  /** Called with the picked size. Pagination then calls onPageChange(1). */
  onPageSizeChange?: (pageSize: number) => void;
  /** "range" needs totalCount and pageSize, and falls back to "page" without them. */
  status?: PaginationStatus;
  /** Total number of rows, for status="range". */
  totalCount?: number;
  collapse?: PaginationCollapse;
  ref?: Ref<HTMLElement>;
}
