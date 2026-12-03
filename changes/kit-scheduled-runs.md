### Added

- **ScheduledRuns: recurring agent runs in one Card.** The header shows the title, a count Badge and an optional New schedule Button (`onCreate`). Each row shows the name, the schedule in plain words, the next run ("Next in 4 min", exact time on hover or focus of the row), the last result (done, failed or skipped, with its time) and an on/off Switch (`onPause` / `onResume`), the row's only control. Turning a schedule on resumes it and starts a run right away: the row shimmers "Running…", then its check or cross draws in and the next run updates. Turning it off stops any run in progress, fades the row to muted and says Paused where the next run was. Times render after mount, from `now` or the list's own clock, so server and client markup match. Motion is off under prefers-reduced-motion.
- **ListView item `metaHint`, `live`, `toggle` and `muted`; list `onToggle`.** `metaHint` shows the full text behind a short meta in a Tooltip while the row is hovered or focused, with no extra tab stop, and adds it to the row name. `live` shows the note in ShimmerText. `toggle` puts a kit Switch at the row end; while that row has focus, Tab reaches its Switch and actions, then leaves the list. `muted` fades the row text. All are optional; lists without them render and tab exactly as before.
- **KitLabels for ScheduledRuns:** `scheduledRuns`, `scheduleCount`, `newSchedule`, `scheduleOn`, `paused`, `running`, `runDone`, `runFailed`, `runSkipped`, `nextRun`, `lastRunAt`, `relativeIn`, `relativeAgo` (and the `RelativeUnit` type).

### Changed

- **ListView no longer passes a native `onToggle` to its root.** The name now means a row's toggle Switch, `(itemId, checked)`.
