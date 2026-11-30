### Added

- **Screens can play a live demo: `simulate`, `simulatePaused` and `onSimulateEnd` on IncidentTimelineScreen and AgentChatWorkspaceScreen.** `simulate="live"` plays the screen's sample story through the states it already has, then holds the last beat. On IncidentTimeline, events arrive while the impact counts tick, the agent's proposal docks, it is approved, and the incident mitigates and resolves. On AgentChatWorkspace, the question lands, two lookups run side by side, the answer streams in, the plan's steps arrive and run, and the OK docks and is approved. `simulate="<page state>"` shows that state's still frame. `simulatePaused` holds the story on its current beat, and `onSimulateEnd` runs on the last beat. With `prefers-reduced-motion` the last beat shows at once. The story also waits while the tab is hidden. The story's sample data replaces data props; callbacks still fire. These props are for docs and demos only.
- **Live motion tokens: `--motion-enter-*`, `--motion-exit-*`, `--motion-tick-*` and `--motion-highlight-*` (duration and easing).** They are aliases of the existing duration and easing tokens. Under `prefers-reduced-motion: reduce` the four durations drop to `--motion-duration-0`.
- **`review` warns `demo-only` when a screen gets `simulate` outside a docs or demo file.** It also shows in the MCP tool `review_ui`.
- **Docs: on screen pages with a story, Live is the first state in the preview's state switch, and the default.** The story plays while the preview is in view. It pauses when the preview scrolls out of view or the tab is hidden, and plays again after a 3-second hold on its last beat. Picking any other state shows that state's still frame. With reduced motion, Live shows the last beat and doesn't autoplay. "Open full screen" on Live plays the story too.

### Changed

- **ActivityFeed (agent variant) and AgentTrail rows that arrive after the first render rise in and get one short brand highlight.** A page still loads without motion.
- **Alert fades and rises in when it mounts.**
- **A Scorecard value that changes rolls (ticks) to the new value, using the same roll as NumberTransition.** The first render does not animate. The value is read once to assistive tech, with no live region, so dashboards don't announce every change. Scoreboard items get this too.
