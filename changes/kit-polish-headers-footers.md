### Changed

- **Card actions sit in the kit card footer, with no divider above them.** The note or secondary action is on the left, and the actions are on the right.
  - DoneCheck, EvalSuite, TaskBrief and FailureClusters lose the line above their actions.
  - ChangeReview, PlanReview, DecisionCard, ExperimentCard, UsageMeter and InlineDiff move their own footer rows into it. On the card-framed ones there is now 16px above the footer (it was 12px or 20px).
  - **ChangeSummary:** View all moves to the right and Ask in Chat stays on the left. The last row no longer draws a line above the footer.
  - **InsightCard:** the actions move to the right and Dismiss moves to the left.
  - **MemoryPanel:** the privacy note becomes the footer's note.
  - **KnowledgeSources:** Add source becomes the footer's start, still on the rows' columns.
- **Document views keep their actions in the header.** This is a deliberate exception to the card footer rule, because a document is not a card. InvoiceDocument keeps Download, Send and Pay at the end of its header row. DocumentPreview keeps page, zoom and Download in its top toolbar.
- **NotificationStack has no divider under its header or above View all.** The lines between groups stay.
- **Agent icons are bare 16px icons, not tiles.** This covers the PricingPlans plan icon, the RunLanes lane icon for an agent with no person, and the RunHandoffsScreen agent icon. In RunLanes and RunHandoffsScreen the icon keeps the Avatar's box, so names still line up.
