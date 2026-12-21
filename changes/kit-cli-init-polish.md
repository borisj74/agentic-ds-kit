### Added

- **`init` also writes `.cursor/mcp.json`.** Cursor connects to the kit's MCP server in a new app without extra setup, the same way `.mcp.json` does for Claude Code.

### Changed

- **The `AGENTS.md` that `init` writes leaves out the "Copy this file to your app root" line.** The app's copy is already in place, so the hint only confused agents.
- **`review --score` examples use `review .`.** In an app made by `init`, that covers `components/patterns/` as well as `app/`. When a path has 0 kit elements, the score now prints a note to check the path; the number itself is unchanged.
