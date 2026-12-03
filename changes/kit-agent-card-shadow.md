### Changed

- **Agent cards rest on the same subtle shadow as Card.** AgentInbox, AgentLanes, AgentPlan, AgentSteering, AgentTrail, AgentOverview, RunningNow, ApprovalCard, DecisionCard, ToolCallCard and PermissionRequest used to sit flat (border only, no shadow). They now take `shadow.xs` through the same shared frame shadow as Card, Scorecard and InsightCard. Radius, padding, border and fill are unchanged. AgentInbox `embedded` stays flat.
- **AgentFleet, AgentTree and AgentMonitor drop their shadow inside a Card.** Before, they always drew `shadow.xs`, so a Card around them doubled the frame. They look the same on their own and now go flat inside a Card, like Scorecard. This also applies to every agent card above.
