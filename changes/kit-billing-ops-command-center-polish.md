### Added

- **ListView shows item.detail under drill rows.** With `interaction="drill"`, a row whose id is in `expanded` (or `defaultExpanded`) shows its detail under it, open and without an expand chevron. The row keeps its drill chevron and still opens with `onOpen`. Drill rows without an expanded id look and work as before, and the dev warning is gone.
- **ApprovalCard `approveAppearance="outline"`.** Approve becomes an outline neutral Button with the same Check icon and keys, for a card shown inline on a page whose header already has the one solid primary. The default stays solid.
- **BillingOpsCommandCenterScreen `approvals[].attentionId`.** Names the queue row an agent proposal fixes, so the proposal shows under that row.

### Changed

- **BillingOpsCommandCenterScreen: one queue plus a lead rail.** The KPIs are now four equal Scorecards (Overdue, Billed, Collected, Failed payments), each with a tinted icon, a badge delta and a trend area sparkline, going two by two on a phone. Needs attention and Waiting on you are now one queue, "10 items need a person", with an All / Agent ready filter and group totals. A failed run's proposal opens in place as an ApprovalCard with an outline Approve. Other proposals show as one-line strips with Review. The Billed vs Collected chart, which marks the gap with a caution band, and Agent activity now sit in the rail.
