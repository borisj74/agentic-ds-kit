### Changed

- **EvalCompareScreen leads with the decision.** The ApprovalCard (or the warning Alert while a regression waits for review) now sits above the EvalSuite block at the full content width, with a "Needs you" eyebrow naming the agent. Re-run moved out of the block footer to an outline Button under the block, full width on phones. The screen no longer overrides PageHeader or EvalSuite styles with a className. The sample improvements now carry a reason, so they group like the regression.

### Added

- **EvalCompareRun takes an optional `finishedAt`.** A label shown as given (e.g. "10:41"); the ApprovalCard eyebrow reads "Collections agent · eval finished 10:41".
