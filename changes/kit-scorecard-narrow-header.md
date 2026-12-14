### Fixed

- **A Scorecard header Badge no longer covers the label in a narrow card.** When the icon, the label's longest word and the Badge can't share a line, the Badge moves to its own line (still at the end). A word wider than the card breaks inside it. Headers that fit look the same as before.

### Changed

- **BillingOpsCommandCenterScreen shows the Run failed Badge on phones too.** The incident's failed card no longer drops it below `--grid-breakpoint-sm`; the Badge moves under the label instead.
- **AgentSpend shows the Over budget Badge on compact blocks too.** The Forecast card no longer drops it below 40rem of block width.
