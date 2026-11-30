### Changed

- **Table freezes its first column when it scrolls sideways.** When a Table is wider than its region, the first header and body cells stay in place while the other columns scroll under them, on the row's own background. A thin `--border-subtle` line marks the frozen column's edge only while the table is scrolled sideways. No new prop; stacked tables (`stack`) are unchanged.

### Fixed

- **Table actions column width.** The header cell of the row-actions column no longer takes the 12rem text-column minimum, so the column stays 56px plus its edge padding.
