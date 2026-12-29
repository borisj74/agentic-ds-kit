### Fixed

- **EvalSuite, PlanReview and AgentSetup draw their missing lines.** EvalSuite's grouped case list, its dividers, the open case and the reply boxes, PlanReview's page decision bar, and the dividers between AgentSetup rows asked for a 1px line that never showed. They now use `--border-faint`, like Card and InlineDiff.
