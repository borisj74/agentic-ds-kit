### Added

- **PlanReviewScreen.** The fourth screen: a person reviews an agent's plan before it runs. An app SideNav (Runs active; in a Drawer below `--grid-breakpoint-md`), a PageHeader with the status line ("Planned · 6 steps · est. 4 min · ~$0.80 · Planner for Alex Morgan · 14:02"), then the PlanReview block: the steps as an ordered list with tool, target, a Low / Medium / High risk Badge, a short why, Approval flags and Edit, Remove, Move up and Move down; What the plan changes (systems and records with counts, plus the estimated run time and cost); the AutonomyDial for the run; and Reject, Request changes and Approve plan, pinned to the bottom. A warning Alert names a High risk step and says whether it waits for your OK; an info Alert names unsaved edits ("1 step removed · order changed") with Undo changes. Props: `plan`, `steps`, `onEditStep`, `onRemoveStep`, `onReorder`, `onAutonomyChange`, `onApprove`, `onReject`, `onRequestChanges`, `workspace`, `user`, `onNavigate`, `loading`, `empty`, `className`. Docs at `/screens/plan-review` with Default, Loading, Empty, Edited, High risk and Changes requested states.
- **AgentPlan: risk, why and reorder.** `steps[].risk` (`"low" | "medium" | "high"`) adds a Badge that names the risk in words; `steps[].why` adds one short muted line under the step; `reorderable` adds Move up / Move down buttons on each draft row, keeps focus on the arrow and announces the new position. All optional; nothing changes when they are left out.
- **PlanReview: reorderable and stickyDecision.** `reorderable` passes through to AgentPlan. `stickyDecision` pins the decision row to the bottom of the scroll area on the card surface, so Approve plan stays in reach on long plans and phones. Both default to false.

### Changed

- **Screen docs: Edited, High risk and Changes requested states.** A screen contract's `states.page` may list `edited`, `high-risk` and `changes-requested` after `default`, `loading` and `empty`, and the docs preview offers them.
- **Showcase: Plan review uses PlanReviewScreen.** The first step of "Ship the billing fix" is now the kit screen as is, with the steps' risk and why.

### Fixed

- **MCP and CLI lookup: an exact id wins.** `get_component` matched ids with punctuation stripped, so `plan-review` (the screen) found `planreview` (the block). An exact id now wins before the loose match.
