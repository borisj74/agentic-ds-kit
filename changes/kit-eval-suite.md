### Added

- **EvalSuite cases take an optional `reason`.** `reason: { label, summary? }` says what the grader found. Regressions with the same label form one group. Leave it out and those regressions go in a last "Other regressions" group.

### Changed

- **EvalSuite groups regressions by reason.** Each group shows its label, case count and summary, with one decision for its unreviewed cases: Flag n or Accept n as expected. The header shows a Progress of reviewed regressions ("1 of 7 regressions reviewed"). The footer says how many are left ("6 regressions left to review, in 3 reasons"). Improvements and All keep the cases table.
- **An EvalSuite case opens in place, not in a Drawer.** It opens under its row with the grader's note, both replies side by side with the changed phrase in strong type, the dataset, tag and case id, and Flag case / Accept as new expected. The case input is no longer shown. Below 40rem, case rows take two lines and the replies stack.
