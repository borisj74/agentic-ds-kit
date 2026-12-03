### Changed

- **DoneCheck checks and crosses draw themselves in.** When a check turns met or not met live, its check or cross draws in once, short and eased. A first load stays still, and reduced motion shows the mark at once.
- **AgentTrail steps draw their check or cross when they finish live, and new rows blur-rise in.** A step that turns done or failed draws its mark once. A row that arrives later now rises out of a light blur (the kit rise-in). Rows already there on first load stay still, and reduced motion drops both.
- **More status marks draw in when they change live.** AgentPlan steps, ToolCallCard (the card and each grouped call), AgentFleet sub-agents, AgentOverview agents, SetupGuide tasks you tick off, RunningNow runs that fail, and AgentMonitor's headline, collapsed bar and final step now draw their check or cross once. A first load stays still, and reduced motion shows the mark at once.
- **One stroke draw for every status mark.** AgentTree, RunLanes, DoneCheck and AgentTrail now share the same check draw (`--motion-duration-300`, `--motion-ease-out`), so they feel like one system. AgentTree and RunLanes look the same as before.
- **DoneCheck's met-over-total bar is always the primary colour.** It used to be dark grey until every check was met.
