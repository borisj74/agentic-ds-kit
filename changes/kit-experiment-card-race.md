### Added

- **Meter `target` draws one tick at a goal, like the 95% a test needs.** Bar only, decorative (say the target in words nearby). Left out, every Meter renders exactly as before.
- **ExperimentCard `confidence` (0 to 1) draws a confidence bar with a mark at 95%.** Left out, only `confidenceNote` shows.

### Changed

- **ExperimentCard reads as a race.** Each variant is a row with a square letter Avatar, its value, its lift against the control ("+12.2% vs control · 50%", kit Delta, neutral until concluded) and a Meter bar sized against the best value: brand for the leader, neutral for the rest. The first variant is the control. The lift and bars come from the leading number of `value`; a value that doesn't start with a number gets neither. The metric shows once, in the meta line with the dates. The FlaskConical and Info icons are gone, the winner row sits on primary-subtle, and every footer action sits at the end (running: Stop ghost, View outline).
