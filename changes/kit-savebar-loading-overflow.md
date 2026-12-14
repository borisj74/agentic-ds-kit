### Fixed

- **SaveBar's buttons never spill out of a narrow bar.** Under 30rem, Discard and Save share one row, but a button can't shrink below its label, so in a bar under about 300px a loading Save (wider by its spinner) ran past the edge. The row now wraps: when both don't fit, Save takes its own full row under Discard. Bars with room, like a full-width bar on a 390 phone, look the same as before.
