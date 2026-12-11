### Added

- **AgentOverview `retryLabel` and `railLimit`.** Give a failed agent `retryLabel` (like "Retry from 4") and its Triage row gets a labelled Retry that calls `onRetry` with its latest failed event. `railLimit` (default 3, `0` for all) sets how many of the latest events the Since rail lists; the rest are counted.
- **ApprovalCard `eyebrow`.** An optional line above the title naming who asks and when. Left out, cards render as before.

### Changed

- **AgentOverview leads with triage.** The lead line counts agents by status. The Needs you mark moves inside the ApprovalCard, which gets a caution edge. All agents becomes a Triage card: failed agents first, with their reason, Review and Retry, then one quiet line for the rest. "All N agents" opens the filtered list in place, and Timeline still works. The Since rail shows the latest 3 events ("Latest 3 · 4 earlier") and marks finished events with a success dot. The total spent no longer shows in the lead line.
