### Added

- **A short contract index for agents.** `agentic-ds-kit/contracts/index.compact.json` has one line per live piece (id, level, kind, path and purpose), about 42 KB instead of 112 KB, so an agent can read it in one go. `AGENTS.md` and the `prototype-from-kit` skill now start there. `contracts/index.json` keeps its shape.
- **`init` writes `.cursor/rules/kit.mdc`.** New apps get a short always-on Cursor rule that points to the contracts and `AGENTS.md`.

### Changed

- **`init` apps run MCP from the installed kit.** `.mcp.json` and `.cursor/mcp.json` start the server from the app's `node_modules` instead of `npx`, so it always matches the app's kit version. Run `npm install` before starting MCP.
- **Clearer choice between AgentOverview and ReviewQueueScreen.** Their contracts now say that a daily page of runs, failures and approvals is AgentOverview, and that ReviewQueueScreen is for checking fields read from a document.

### Fixed

- **A failed agent no longer reads Idle in the AgentOverview Timeline.** Its lane shows a Failed badge when its latest task failed, even after the failure leaves the time window. The deprecated AgentLanes shows the same badge.
- **Paths in the `AGENTS.md` that `init` writes.** They now point to `node_modules/agentic-ds-kit/contracts/`.
- **Out-of-date summaries in `contracts/index.json`.** They are now copied from each contract, like the intent and level.
