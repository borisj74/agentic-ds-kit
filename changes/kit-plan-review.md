### Added

- **AgentPlan `headerEnd`, `band`, `lanes` and `footer` (opt-in).** A slot beside the title, a full-width band under the header, a per-step "Runs alone" / "Waits for you" lane (the Approval badge hides while lanes show) and footer content after Add step. Plans without them render as before.
- **AutonomyDial `layout="compact"` (opt-in).** The stops in one row with a check on the active stop and the description as one caption line, for a card header; it stacks one stop per row when its container is under 40rem.
- **ChangeSummary `layout="strip"` (opt-in).** A frameless band of figures (before → after and the Delta), four across or two per row under 40rem, with no on-screen sentiment words.

### Changed

- **PlanReview is one plan card.** The autonomy stops sit in the plan header, what the plan changes is a strip under it, each step says whether it runs alone or waits for you at the chosen stop, and the decision is the card footer. The hint now names the steps that wait, e.g. "Runs 6 steps, stops once for your OK at step 2". Same props.
