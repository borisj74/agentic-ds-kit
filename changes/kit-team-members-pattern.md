### Added

- **New `team-members` pattern (`npx agentic-ds-kit add team-members`).** It renders the Team page inside the settings example. It shows how many seats are left, with a Meter and a text legend, and lists everyone in a ListView grouped by role. Each group header says what that role can do. Invites sit in their role group and show who sent them and when they expire. On wide screens you can select rows, or a whole group, then use Move to role or Remove (Remove asks for confirmation first). The pattern also has a "Just you" empty state, an invite Drawer and a loading state. `add` also copies the settings example it renders into.
- **ListView: group descriptions and group select-all (opt-in).** `ListViewGroup.description` adds one plain line after a group's label. It moves under the label when the header is narrow. With `selection="multiple"`, `groupSelectAll` adds a named select-all Checkbox to each group header. It is checked when every enabled row is selected and indeterminate when only some are.

### Changed

- **Flush ListView rows no longer shrink on press.** Flush rows fill a whole pane or Card, so the 1% press scale moved their edges (checkbox, Badge, menu) by several pixels. The selection fill and brand edge are enough feedback. Non-flush rows still shrink on press.
