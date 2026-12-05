### Changed

- **Kit components use the semantic radius tokens** (`--radius-control-*`, `--radius-surface-*`, `--radius-media-*`, `--radius-pill`) instead of the primitive `--radius-sm` / `-md` / `-lg` / `-xl` / `-full`. Corners now follow a theme's control, surface and media radius.
- **Small chips and menu rows go from 4px to 2px corners** (`--radius-control-sm`, like Combobox options and Calendar pills): Badge, Tag and its remove button, Kbd and shortcut keys, Delta and Scorecard soft deltas, DropdownMenu, Command and KnowledgeSources menu items, Input's reveal button, TaskBoard's add row, RunLanes' gate and gate label, AgentLanes' now marker, ExperimentCard's letter tile, AuditLogScreen's actor icon and CitedAnswer's site icon.
- **Avatar's square sm goes from 4px to 6px** (`--radius-media-sm`), the same as square md.
- Every other swap keeps its rendered value.
