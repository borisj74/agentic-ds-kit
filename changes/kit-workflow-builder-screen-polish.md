### Added

- `--layout-rail-lg` (25rem): a wider rail for settings panels, used by WorkflowBuilderScreen's rail.

### Changed

- WorkflowBuilderScreen: the flow is a compact numbered list of step rows (number, icon, name and summary on one line, type, Configure and the step menu) with both Condition paths in view; the step library opens in a Drawer from Add step at every width instead of an inline panel; insert points show on hover, focus and touch without changing the link's height.
- WorkflowBuilderScreen: with no step open and steps that need setup, the rail shows a kit SetupGuide ("Before it goes live") with Set up on each step, replacing the needs-setup Alert, Set up next and Show all. Below `--grid-breakpoint-lg` the flow bar's "n need setup" opens it.
- WorkflowBuilderScreen: the inspector reads Name, Instructions, "Tell me after each try" with its hint, Autonomy, then Agent permissions and Delete step on one row; the flow bar counts paths, not branches; on phones the paths stack in one straight column and controls are 40px.
- WorkflowBuilderScreen known diff: AutonomyDial stacks in the 400px rail (Paper shows one row). The four sm stops need about 409px in one row and the rail body is 366px.
