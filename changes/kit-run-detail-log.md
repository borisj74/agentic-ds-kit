### Added

- `RunDetail` `calls="inline"`, the new default: the pending `ApprovalCard` (compact) sits on top and stays while you open steps, the `AgentMonitor` header row shows the clock, cost so far and status, and each step in the `AgentTrail` "Steps" opens its `ToolCallCard` in place. `AgentTree` sits beside it with no inline Approve, and Ask fills the side column.
- `RunDetail` `steps[].retryOf`: a failed step and its passing retry fold into one recovered row ("Passed on retry · failed once") that opens to the failed call and an "Attempt 2 passed" line.
- `AgentTrail` steps take optional `detail` (content that opens under the step) and `statusLabel` (shown in place of the status word). Rail variant only.
- `AgentMonitor` `headerOnly`: the header row alone (name, meta, clock, cost so far, status) with run actions below.

### Changed

- `RunDetail` now defaults to `calls="inline"`. Pass `calls="selected"` to keep the previous layout; `calls="all"` is unchanged.
- `ApprovalCard` `variant="compact"` is now also allowed standalone in `RunDetail` `calls="inline"`.

### Fixed

- `AgentTree` connectors: without fold controls, each rail now drops from under the parent's status icon (not an empty chevron slot) and each branch runs to just before the child's icon. Selected and waiting outlines paint above the connector lines.
- `AgentTree` at phone width (`--grid-breakpoint-sm`, 640px and below): the time column is hidden and rows without fold controls drop the empty chevron slot, so agent names, status and cost fit without truncation.
