### Changed

- **EvalCompareScreen leads with the decision.** The ApprovalCard (or the warning Alert while a regression waits for review) now sits above the EvalSuite block at the full content width, with a "Needs you" eyebrow naming the agent. Re-run moved out of the block footer to an outline Button under the block, full width on phones. The screen no longer overrides PageHeader or EvalSuite styles with a className. The block opens on the new Changed view (Regressions while one waits for review). The sample improvements now carry a reason, so they group like the regression.

### Added

- **EvalSuite has a Changed view.** `view="changed"` shows the cases that regressed or improved, grouped by reason with regressions first and a small "Got worse" or "Got better" line above each group, then one quiet row for the cases that gave the same result, with "Show all" to switch to All. The tabs read Changed · Regressions · Improvements · All with counts. EvalSuite still opens on Regressions by default.
- **EvalCompareRun takes an optional `finishedAt`.** A label shown as given (e.g. "10:41"); the ApprovalCard eyebrow reads "Collections agent · eval finished 10:41".
- **EvalSuite takes `showSummary` (default true).** `false` hides the comparison strip, the "n of m regressions reviewed" bar and the "ready to replace" line, for a page that already states the gain and cost. With no buttons the footer is gone. EvalCompareScreen passes it false once the run is done, so the numbers aren't said twice.
- **ApprovalCard footer in a narrow card.** Below 30rem the card hides the "⌘⏎ approve · Esc deny" hint and puts Deny and Approve in one row, half the width each, in the same order as on wide cards; Approve drops its leading Check icon so its label stays on one line. Wide cards are unchanged.
