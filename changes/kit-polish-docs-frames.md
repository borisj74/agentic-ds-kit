### Changed

- **Docs: every preview sits in one of three frames.** Demos are 390 wide (controls and narrow layouts), 480 (cards) or the full canvas (charts, tables, calendars and page-wide pieces), set by the docs-only vars `--docs-frame-sm` and `--docs-frame-md`. They replace the old mix of 16 to 56rem caps. The agent cards (AgentPlan, AgentMonitor, AgentCheckpoints, AgentTrail, ApprovalCard, ToolCallCard, PermissionRequest, CitedAnswer) now preview at card width instead of filling the canvas, so they read at the same size as Card. AgentFleet stays full width. No kit component changed.
