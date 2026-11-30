### Added

- **BillingOpsCommandCenterScreen.** A new screen: the morning page of a billing operations lead. It has the shared app nav (Overview; in a Drawer below `--grid-breakpoint-md`) and a PageHeader with a Today / 7d / 30d SegmentedControl and one solid primary: Retry failed runs while a payment run failed, New invoice otherwise. Below it:
  - **Incident:** a danger Alert with View run when a payment run failed. The rows it touches move into an "Affected by" group with a Run failed note.
  - **KPIs:** a Scoreboard of Billed, Collected, Overdue and Failed payments, each with a delta and a hint. Collected shows a Meter of how much of billed came in, Overdue a reference sparkline with the range dates, and Failed payments a Badge with how many runs are critical.
  - **Needs attention:** a drill ListView grouped Failed runs, Disputes and Overdue accounts, with a severity Badge in words (Critical, High, Medium), over the Billed against Collected LineChart.
  - **Agents rail:** Waiting on you (drill rows of agent actions with a risk Badge and an outline Review; rows get the rounded inset hover) and Agent activity (ActivityFeed `variant="agent"`).
  - **Drawer:** a failed run with its facts and AgentTrail, Open run and Retry run; a dispute or overdue account with Open customer and Respond or Send reminder; an approval as the kit ApprovalCard. A Toast confirms each action.

  The rail moves under the main column below `--grid-breakpoint-lg`. Props: `metrics`, `attention`, `approvals`, `activity`, `chart`, `incident`, `range`, `defaultRange`, `onRangeChange`, `onOpen`, `onApprove`, `onDeny`, `onAction`, `onNavigate`, `workspace`, `user`, `loading`, `error`, `onRetry`, `className`. Docs at `/screens/billing-ops-command-center` with these states: Default, Loading, All clear, Incident, Approvals cleared and Error.

### Changed

- **Screen docs: the incident and approvals-cleared states.** A screen contract's `states.page` may list them, and the docs preview offers them.
