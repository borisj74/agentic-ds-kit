"use client";

import { useId, useState } from "react";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { Select } from "../Select";
import type { PaginationProps } from "./Pagination.types";
import { cx } from "../shared/cx";
import styles from "./Pagination.module.css";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";

export type { PaginationProps, PaginationSize, PaginationStatus, PaginationCollapse } from "./Pagination.types";

const ICON_SIZE = { sm: 14, md: 16 } as const;

function clampCount(value: number): number {
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.floor(value);
}

function clampPage(value: number, count: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(count, Math.max(1, Math.round(value)));
}

type WindowNode = { kind: "page"; page: number } | { kind: "ellipsis"; id: string };

function pageWindow(current: number, count: number): WindowNode[] {
  if (count <= 7) {
    return Array.from({ length: count }, (_, i) => ({ kind: "page" as const, page: i + 1 }));
  }

  const pages = new Set<number>([1, count, current]);
  if (current - 1 >= 1) pages.add(current - 1);
  if (current + 1 <= count) pages.add(current + 1);

  const sorted = [...pages].sort((a, b) => a - b);
  const nodes: WindowNode[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const page = sorted[i];
    if (i > 0 && page - sorted[i - 1] > 1) {
      nodes.push({ kind: "ellipsis", id: `gap-${sorted[i - 1]}-${page}` });
    }
    nodes.push({ kind: "page", page });
  }
  return nodes;
}

/** 1-based first and last row on this page, clamped to the total. */
function rowRange(page: number, pageSize: number, totalCount: number) {
  const total = Number.isFinite(totalCount) ? Math.max(0, Math.floor(totalCount)) : 0;
  if (total === 0) return { start: 0, end: 0, total };
  const size = Math.floor(pageSize);
  const start = Math.min(total, (page - 1) * size + 1);
  const end = Math.min(total, page * size);
  return { start, end, total };
}

export function Pagination({
  page,
  defaultPage = 1,
  pageCount,
  onPageChange,
  showPages = true,
  showLabels = true,
  showPreviousNext = true,
  size = "md",
  compact = false,
  showFirstLast = false,
  pageSizeOptions,
  pageSize,
  onPageSizeChange,
  status = "none",
  totalCount,
  collapse = "never",
  "aria-label": ariaLabelProp,
  className,
  ref,
  ...rest
}: PaginationProps) {
  const labels = useKitLabels();
  const selectId = useId();
  const ariaLabel = ariaLabelProp ?? labels.pagination;
  const count = clampCount(pageCount);
  const isControlled = typeof page === "number";
  const [uncontrolled, setUncontrolled] = useState(() => clampPage(defaultPage, count));
  const current = clampPage(isControlled ? page : uncontrolled, count);
  const iconPx = ICON_SIZE[size];

  function go(next: number) {
    const nextPage = clampPage(next, count);
    if (nextPage === current) return;
    if (!isControlled) setUncontrolled(nextPage);
    onPageChange?.(nextPage);
  }

  function changePageSize(value: string | string[]) {
    const next = Number(Array.isArray(value) ? value[0] : value);
    if (!Number.isFinite(next) || next <= 0) return;
    onPageSizeChange?.(next);
    // A new page size reflows every page, so go back to the first one.
    if (!isControlled) setUncontrolled(1);
    onPageChange?.(1);
  }

  const compactItems = (
    <>
      <Button
        size={size}
        appearance="ghost"
        mode="neutral"
        iconStart="ChevronLeft"
        ariaLabel={labels.previousPage}
        disabled={current <= 1}
        onClick={() => go(current - 1)}
      />
      <span className={cx(styles.status, styles[size])} aria-live="polite">
        <span aria-hidden="true">{labels.pageOf(current, count)}</span>
        <span className={styles.srOnly}>{labels.pageStatus(current, count)}</span>
      </span>
      <Button
        size={size}
        appearance="ghost"
        mode="neutral"
        iconStart="ChevronRight"
        ariaLabel={labels.nextPage}
        disabled={current >= count}
        onClick={() => go(current + 1)}
      />
    </>
  );

  if (compact) {
    return (
      <nav {...rest} {...nisthaAttr("pagination", rest)} ref={ref} aria-label={ariaLabel} className={cx(styles.nav, styles.compact, className)}>
        {compactItems}
      </nav>
    );
  }

  const pagerItems = (
    <>
      {showFirstLast ? (
        <Button
          size={size}
          appearance="ghost"
          mode="neutral"
          iconStart="ChevronsLeft"
          ariaLabel={labels.firstPage}
          disabled={current <= 1}
          onClick={() => go(1)}
        />
      ) : null}

      {showPreviousNext ? (
        showLabels ? (
          <Button
            size={size}
            appearance="ghost" mode="neutral"
            iconStart="ChevronLeft"
            disabled={current <= 1}
            onClick={() => go(current - 1)}
          >
            {labels.previous}
          </Button>
        ) : (
          <Button
            size={size}
            appearance="ghost" mode="neutral"
            iconStart="ChevronLeft"
            ariaLabel={labels.previous}
            disabled={current <= 1}
            onClick={() => go(current - 1)}
          />
        )
      ) : null}

      {showPages
        ? pageWindow(current, count).map((node) => {
            if (node.kind === "ellipsis") {
              return (
                <span key={node.id} className={styles.ellipsis} aria-hidden>
                  <LucideByName name="Ellipsis" size={iconPx} />
                </span>
              );
            }

            const isCurrent = node.page === current;
            return (
              <Button
                key={node.page}
                size={size}
                appearance={isCurrent ? "outline" : "ghost"} mode="neutral"
                aria-current={isCurrent ? "page" : undefined}
                onClick={() => go(node.page)}
              >
                {String(node.page)}
              </Button>
            );
          })
        : null}

      {showPreviousNext ? (
        showLabels ? (
          <Button
            size={size}
            appearance="ghost" mode="neutral"
            iconEnd="ChevronRight"
            disabled={current >= count}
            onClick={() => go(current + 1)}
          >
            {labels.next}
          </Button>
        ) : (
          <Button
            size={size}
            appearance="ghost" mode="neutral"
            iconStart="ChevronRight"
            ariaLabel={labels.next}
            disabled={current >= count}
            onClick={() => go(current + 1)}
          />
        )
      ) : null}

      {showFirstLast ? (
        <Button
          size={size}
          appearance="ghost"
          mode="neutral"
          iconStart="ChevronsRight"
          ariaLabel={labels.lastPage}
          disabled={current >= count}
          onClick={() => go(count)}
        />
      ) : null}
    </>
  );

  const hasPicker = Array.isArray(pageSizeOptions) && pageSizeOptions.length > 0;
  const canRange =
    typeof totalCount === "number" && typeof pageSize === "number" && Number.isFinite(pageSize) && pageSize >= 1;
  const statusKind = status === "range" && !canRange ? "page" : status;
  const range = statusKind === "range" ? rowRange(current, pageSize as number, totalCount as number) : null;
  const isBar = hasPicker || statusKind !== "none";

  let full = pagerItems;
  if (isBar) {
    full = (
      <>
        <div className={styles.meta}>
          {hasPicker ? (
            <span className={styles.picker}>
              <span className={cx(styles.metaText, styles[size])} aria-hidden="true">
                {labels.rowsPerPage}
              </span>
              <span className={styles.select}>
                <Select
                  id={selectId}
                  size={size}
                  ariaLabel={labels.rowsPerPage}
                  options={pageSizeOptions.map((option) => ({ value: String(option), label: String(option) }))}
                  value={typeof pageSize === "number" ? String(pageSize) : undefined}
                  defaultValue={typeof pageSize === "number" ? undefined : String(pageSizeOptions[0])}
                  onChange={changePageSize}
                />
              </span>
            </span>
          ) : null}
          {statusKind !== "none" ? (
            <span className={cx(styles.metaText, styles[size])} role="status" aria-live="polite" aria-atomic="true">
              {range ? (
                <>
                  <span aria-hidden="true">{labels.resultRange(range.start, range.end, range.total)}</span>
                  <span className={styles.srOnly}>{labels.resultRangeStatus(range.start, range.end, range.total)}</span>
                </>
              ) : (
                labels.pageStatus(current, count)
              )}
            </span>
          ) : null}
        </div>
        <div className={styles.pager}>{pagerItems}</div>
      </>
    );
  }

  if (collapse === "narrow") {
    return (
      <nav {...rest} {...nisthaAttr("pagination", rest)} ref={ref} aria-label={ariaLabel} className={cx(styles.collapsible, className)}>
        <div className={cx(styles.nav, isBar && styles.bar, styles.full)}>{full}</div>
        <div className={cx(styles.nav, styles.compact, styles.narrow)}>{compactItems}</div>
      </nav>
    );
  }

  return (
    <nav {...rest} {...nisthaAttr("pagination", rest)} ref={ref} aria-label={ariaLabel} className={cx(styles.nav, isBar && styles.bar, className)}>
      {full}
    </nav>
  );
}
