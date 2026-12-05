### Added

- **`--icon-size-xs` (0.75rem, 12px)**, the one icon size for meta (caption) lines. It sits beside `--icon-size-sm` and is documented in `tokens/usage.json`.
- **Heatmap and ScatterChart: `isLoading`, `error` and `onRetry`**, the same as LineChart and BarChart. They show the chart frame's skeleton or its "Couldn't load" row.
- **DataTable: `state`, `errorMessage` and `onRetry`**, the same names and `TableState` as Table. loading shows Skeleton rows under the header, error shows LoadError, and empty shows a small Empty.

### Changed

- **Errors use the kit LoadError.** AgentInbox, MemoryPanel and TraceWaterfall show the md size in place of their body. UsageMeter, ContextWindow, CitedAnswer, AgentSteering and PermissionRequest show the sm size, with Retry when `onRetry` is set. AgentMonitor's failure reason, AgentPlan's failed-step error and DecisionCard's error use sm with no Retry (AgentMonitor keeps Retry in its footer).
- **Empty lists use the kit Empty, sm.** This covers AgentCheckpoints, BarList, CitedAnswer's `emptyText`, the DataGrid and DataTable empty cell, and RunningNow's `emptyText` and `idleText`. AgentCheckpoints drops its second line.
- **TraceWaterfall's empty state is one line**, "No spans recorded".
- **Icons in meta (caption) lines are 12**, sized with `--icon-size-xs`. They were 12 or 14. This covers TagInput, AutonomyDial, FailureClusters, ContextWindow, RunCost, the chart table toggle, Table and HeaderCell sort arrows, InlineDiff, AgentInbox, CitedAnswer, TraceWaterfall, AgentFleet, AgentLanes, RunLanes, ToolConnections, AgentCheckpoints, ChangeSummary, Chat's sources line, Field, MemoryPanel, TaskBoard and Delta sm. Icons in sm buttons stay 14.
