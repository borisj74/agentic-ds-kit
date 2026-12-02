### Added

- **Pagination works as a table footer.** New props: `pageSizeOptions`, `pageSize` and `onPageSizeChange` add a "Rows per page" kit Select (a new size also calls `onPageChange(1)`); `status="page" | "range"` with `totalCount` shows "Page 2 of 10" or "26–50 of 240" in a polite live region; `showFirstLast` adds icon-only First page and Last page buttons; `collapse="narrow"` switches to the compact layout under 480px of container width. Without them Pagination looks the same as before.
- **New kit labels** `pagination`, `firstPage`, `lastPage`, `rowsPerPage`, `resultRange` and `resultRangeStatus`, so the Pagination nav name and its new text can be translated with `KitLabelsProvider`.
- **`ChevronsLeft` and `ChevronsRight` are curated icons** and render without `icons-on-demand`.

### Fixed

- **Pagination puts `aria-current="page"` on the current page button**, not on a wrapper span.
