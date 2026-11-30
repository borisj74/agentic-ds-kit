### Added

- **WorkflowBuilderScreen.** The ninth screen: one workflow's builder on one page, with no canvas and no drag library. It has the shared app nav (Workflows under Agents) and a PageHeader with the breadcrumb (Workflows / the workflow), a status Badge (Draft, Live, Paused), Last saved, Test run, Publish and a menu (Duplicate, Version history, Delete workflow, which asks first in an AlertDialog). Below it are three columns:
  - **Step library:** a searchable ListView grouped by Triggers, Agents, Actions and Logic. Picking a step adds it after the open step, or at the end.
  - **Flow:** in a frame like DocumentPreview's: a top bar with the workflow name, "7 steps · 2 branches" and zoom, over a tinted canvas. An ordered list of kit Cards, each with the step's icon, name, a one-line summary, a Configured / Needs setup / Error Badge and Configure. A + insert point sits on the line between steps. A Condition splits like an org chart: a stem to a node, then rounded elbows into its Yes and No paths, each labelled above its column. The path a test run took is drawn in the brand colour. Steps move with Move up and Move down in the step menu or with Alt+arrow keys, and a live region says where they went.
  - **Inspector:** the step's fields (Select, Input, NumberInput, Switch, Textarea), an agent step's AutonomyDial and Agent permissions link, and Delete step.

  A warning Alert says how many steps need setup, with Set up next (each step in turn) and Show all (the per-step list). Test run swaps the inspector for an AgentTrail of step-by-step results with Open in Run / Handoffs. Below `--grid-breakpoint-lg` the library opens in a Drawer; below `--grid-breakpoint-md` the nav and the inspector do too. Props: `workflow`, `selectedStepId`, `onSelectStep`, `onChange`, `onPublish`, `onTestRun`, `onAction`, `onNavigate`, `validation`, `testRun`, `workspace`, `user`, `loading`, `readOnly`, `className`. Docs at `/screens/workflow-builder` with Default, Step selected, Needs setup, Test run, New workflow, Loading and Read-only (Live) states.
- **`layout-workspace--start-rail`.** A layout-workspace with a rail on each side of the main column: a start rail at `--layout-sidebar` (a library or outline), the main column, then the end rail at `--layout-rail`. Both rails stay flush. Below `--grid-breakpoint-md` the columns stack like the plain workspace.

### Changed

- **Screen docs: Test run state.** A screen contract's `states.page` may list `test-run`, and the docs preview offers it.
