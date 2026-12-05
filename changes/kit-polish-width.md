### Changed

- **Block components fill their container.** UsageMeter, DecisionCard, RunCost, ExperimentCard, ChangeSummary, AgentSteering, AgentPlan, CommentThread, the inline CommentsPanel and the inline NotificationStack no longer cap themselves at 24 or 25rem. Scorecard fills its container at every size; `size` still sets padding and type. Its `fill` prop stays and now only pins the footer to the bottom, so footers line up across a row; the contract note says so. ColorPicker drops its 20rem cap. Put them in a grid, a column or a `layout-metrics` row to set their width. The NotificationStack bell popover stays 24rem.
- **Search fields fill their row.** DataTable, AgentsListScreen, AuditLogScreen, NotificationsInboxScreen and IntegrationPicker search fields grow to the space the toolbar gives them, instead of stopping at a fixed width.
- **Chat answers keep a reading length.** An assistant answer's text stops at `--grid-width-sm`; tables, charts and other parts under it still use the full width.
- **Cell and Calendar widths sit on the spacing scale.** Cell's select and progress slots and Calendar's list time column now use `--space-*` sizes (160, 128 and 160px).

### Fixed

- **ApprovalCard's one-line description shows in full on hover.** In AgentMonitor the compact card cuts the description with an ellipsis; it now has a title tooltip with the whole text. Screen readers still get it through `aria-describedby`.
- **AgentMonitor's header meta stays on one line.** On narrow cards the agent · project line was wrapping; it now truncates with a title tooltip, like the run name.
