### Changed

- **An invalid `DataGrid` cell no longer has a ring until you edit it.** It shows the danger icon with its value in danger text; the ring appears on the open input.

### Added

- **`DataGrid` can lock cells and whole rows.** `isRowReadOnly(row)` and a column's `readOnly` show plain text instead of a control. Tab skips locked cells, `validate` does not run on them, and a read-only row has no Remove button.
- **`DataGrid` rows can open to show detail.** `expanded` takes the same `{ id, content }` or array as `Table`, and `onExpandedChange` adds an expand control to each row.

### Fixed

- **`DataGrid` keeps a select or date picked just before pressing Tab.** Moving on could write the old value back.
