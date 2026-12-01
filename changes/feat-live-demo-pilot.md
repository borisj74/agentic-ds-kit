### Added

- **Live motion tokens: `--motion-enter-*`, `--motion-exit-*`, `--motion-tick-*` and `--motion-highlight-*` (duration and easing).** They are aliases of the existing duration and easing tokens: enter 500ms on the emphasized (decelerate) curve, exit 320ms ease-in, tick 750ms spring-soft, highlight 1s ease-out. Under `prefers-reduced-motion: reduce` the four durations drop to `--motion-duration-0`.

### Changed

- **ActivityFeed (agent variant), AgentTrail and Chat rows that arrive after the first render open their height, so the rows around them glide instead of jumping.** About 120ms later the row's content fades and rises by `--space-1`, and feed and trail rows get one short brand highlight. Rows that arrive together come in one after another, 180ms apart. A page still loads without motion.
- **Chat follows new messages with a scroll that uses the enter duration and easing instead of snapping to the foot.** Text streaming into the last message is followed only while the reader is near the foot. The first render and reduced motion still snap.
- **AgentTrail step status (icon and word) and IncidentTimeline's status Badge crossfade when they change,** over the enter duration, using BlurCrossfade.
- **Alert fades and rises in when it mounts.**
- **A Scorecard value that changes rolls (ticks) to the new value, using the same roll as NumberTransition.** The first render does not animate. The value is read once to assistive tech, with no live region, so dashboards don't announce every change. Scoreboard items get this too.
