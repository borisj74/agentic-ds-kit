### Added

- **AgentPlan times each step live.** While the plan runs, the current step shows how long it has been going. The time freezes on the row when the step finishes or fails, and Retry starts it again from zero. Times are kept in the component, so a plan that mounts mid-run starts with none.

### Changed

- **AgentPlan steps tick and breathe.** When a step turns current, done or failed, its marker crossfades. The running step's marker gets a soft halo every two seconds (not while it waits for approval). A step that fails flashes one danger wash. Rows rise in out of a light blur. Nothing moves under reduced motion, and the running step shows a still ring instead.
