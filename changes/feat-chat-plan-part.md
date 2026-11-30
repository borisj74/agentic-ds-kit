### Added

- **Chat: plan part.** An assistant message can carry `{ type: "plan", plan }`, which renders a kit AgentPlan at the message's full width, like the text and figures around it. In the thread it defaults to `maxVisibleSteps` 3, `stickyFooter` and `approvalLinks`; the plan's own props win. When the newest draft plan's footer scrolls out of the thread's view, a small pill above the composer says "Plan waiting for approval" with an arrow toward it. It scrolls only the thread, not the page, and focuses the plan's primary. The pill's text is the new KitLabels key `chatPlanWaiting`. `ChatPlan` is exported.
- **AgentPlan: long plans.** All of these are opt-in; the defaults are unchanged.
  - `maxVisibleSteps` shows the first steps, then a "Show all N steps" row. It never hides only one step, and it always shows the current or failed step.
  - `stickyFooter` keeps the footer at the bottom of the nearest scroll area while the card is in view. A host whose scroll area has bottom padding sets `--plan-sticky-offset` to minus that padding.
  - `approvalLinks` turns the summary's approval count into a link that opens, scrolls to and focuses the first step needing approval. The footer then says "1 step needs your approval".
  - `acceptLabel` (default "Accept plan") renames the primary, and `onDeny` with `denyLabel` (default "Deny") adds an outline button before it.
