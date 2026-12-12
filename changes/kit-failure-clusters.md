### Added

- **FailureCluster takes `fixedAt`, `issue` and `previousTrend` (all optional).** `fixedAt` (e.g. "Thu") makes a regressed row read "Fixed Thu, back this period"; `issue: { key, href? }` shows the tracking issue (e.g. OPS-212) after the row's trend and beside the opened cause; `previousTrend` draws the previous window as a dashed line in the chart. New `FailureIssue` type. New KitLabels keys: `failureGroup`, `failureNeedLook`, `failureBack`, `failureFact`, `failureChartRead`, `failureAverage`, `failurePrevious`, `failureRecentRuns`, `failureRecentRunsFor`.

### Changed

- **FailureClusters lists causes by what needs a person.** The list is grouped into Needs a look (Regressed first, then New, each largest first), Known and Fixed, each with a 32px header and its run total, and every row shows the error's first line in mono. The lead adds "3 need a look". The opened cause reads like a ticket: an 18px title with its status, the cause in a sentence, a facts row (failed runs, agents, first and last seen; 2 × 2 when narrow), the failing call, then the chart with the average as a reference line, the hours above it marked and the last value labelled, with the actions after it above a rule. Recent runs moved out of the detail into a full-width flush Card under the list and the detail, without the repeated table caption. The default selection is still the largest cause.
