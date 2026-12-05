### Changed

- **Card titles are 14/20 at heading weight (550), the same as the agent cards.** They were 16. Card's default title changes in both sizes; sizes still differ only by padding. The titles that change:
  - Card, and every kit piece that renders a Card title: AssumptionLog, TerminalStream, UsageBilling, BillingOpsCommandCenterScreen, CustomerDetailScreen, IncidentTimelineScreen, NotificationsInboxScreen and SettingsPreferencesScreen.
  - ExperimentCard.
  - The chart title in BarChart, ComboChart, Heatmap, LineChart, PieChart and ScatterChart.
- **HelpPopover's title is 14 (label size).** It was 18.
- **Block titles inside components are 18.** They were 24. This covers ActivityFeed, AgentOverview, ChangeReview, KpiBoard, LiveSession, PlanReview, Plans, RunDetail, UsageBilling and WorkBoard. Page headings (PageHeader) stay 24.
- **EvalSuite and FailureClusters titles are 18 block titles.** They were 16. Each is a section that holds rows and a table, not one Card. FailureClusters' selected-cause title goes from 16 to 14, one step under it.
- **Plans' FAQ heading is 14**, one step under the new 18 block title. It was 18.
- **Icons in rows, buttons and headers are 16.** They were 14, 18 or 20:
  - 14 to 16: RunningNow's status icon, the Card icon tile, DropdownMenu's nav chevron, AgentFleet's collapse button, the Combobox and MultiSelect option check, ListView's group chevron, AgentsListScreen's last-run icon, RunHandoffsScreen's arrow, DocsNav's chevrons, AgentMonitor's tool buttons, Breadcrumb's separator and overflow, KnowledgeSources' type tile and Add source menu chevron, AgentSteering's agent icon and AgentLanes' popover close.
  - 18 to 16: Alert.
  - 20 to 16: Toast, the Section icon tile and IntegrationPicker's detail logo.
  - SetupGuide's "You're all set" check goes from 24 to 20, the size Empty lg uses.
- Icons in meta (caption) lines and in sm buttons keep 12 or 14.
- **Checkbox's check and dash use `--icon-stroke`**, like every other kit icon. Spinner md uses `--icon-size-sm`. Chart line strokes use `--border-width-thin` and `--border-width-medium` (same 1px and 2px).
