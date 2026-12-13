### Added

- **PlanReview `showHeading`.** Defaults to `true`. Pass `false` when the page title already asks the question: the h2 and lead drop, and the section is named by `title`.
- **PlanReview `decisionPlacement`.** `"card"` (default) keeps the decision in the plan card's footer. `"page"` moves it to a bar after the card, pinned to the bottom of the scroll area and as wide as the page panel, with stacked `lg` buttons below 40rem.
- **ChangeSummary items can be one figure.** Leave out `before`, `delta` and `direction` together and the item shows `after` alone, with no arrow or Delta.

### Changed

- **PlanReviewScreen asks the question in its page title.** A Runs breadcrumb sits above it and the proposal is the subtitle ("Planner proposes 6 steps on northwind/billing for Alex Morgan · 14:02. Nothing runs until you approve."). The plan is one run sheet with a single "Run, estimated" figure, and the decision is a full-width bar pinned to the bottom of the panel. The All runs action is gone; the breadcrumb goes back to Runs.
- **AgentPlan shows only High risk while `lanes` show.** Low and Medium risk Badges hide, like the Approval badge already does.
