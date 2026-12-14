### Changed

- **Screens no longer style kit component roots through `className`.** AgentsListScreen, CustomerDetailScreen, EvalCompareScreen, RunHandoffsScreen, PlanReviewScreen, ReviewQueueScreen and WorkflowBuilderScreen now put their layout rules on wrapper elements they own, or use public props (ShimmerText `size="sm"`). The rendered DOM gains these wrappers. Nothing else changes, except a sub-pixel width shift in WorkflowBuilder's inspector footer on phones. A new kit test fails if a screen passes `className` to a kit component again.
