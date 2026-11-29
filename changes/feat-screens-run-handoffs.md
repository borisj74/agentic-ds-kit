### Added

- **RunHandoffsScreen.** The second screen: one multi-agent run as a whole page. An app SideNav (Runs active; in a Drawer below `--grid-breakpoint-md`), a PageHeader with the run title, Stop run (confirmed in an AlertDialog) and a … menu, RunLanes, and a Table of handoffs (From, To, What changed hands, State, At, and a chevron that opens the task in the lanes) with Reject and Approve on the row that needs you. Props: `run`, `agents`, `handoffs`, `onApprove`, `onReject`, `onStop`, `onSelectTask`, `onNavigate`, `workspace`, `user`, `loading`, `empty`, `className` (`workspace` and `user` take the same shapes as SettingsPreferencesScreen's); sample data when they're left out. Docs at `/screens/run-handoffs` with Default, Loading, Empty and Live states.
- **RunLanes.** A new organism: a run as swimlanes, one lane per agent or person, task cards in step columns (done, running, failed, waiting, planned), elbow connectors for every handoff (dashed into planned work), an approval gate, and start and end marks. Each card opens a kit Popover with badges, duration, agent, description and From / To; the gate's popover has Reject and Approve, named by what they approve. The lanes read as a list of tasks per agent, and they scroll sideways with the lane headers pinned when the run is wider than the space.

### Changed

- **Table: `headerDivider`.** `"default"` (unchanged) or `"none"`, which drops the line under the header row so the header sits flat with the rows. Row lines stay with `rowDividers`. RunHandoffsScreen's handoff table uses `none`.
- **Screen docs show the page states each screen lists.** A screen contract's `states.page` may add `live` after `default`, `loading` and `empty`, and the docs preview offers it.
