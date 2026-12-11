### Added

- **LineChart can lead with its finding and compare against a prior period.** New opt-in props: `finding` puts the chart's point in one large line between the title and description, with the legend beside the Table toggle (and on its own row when the chart is narrow). `xBands` shades more stretches than `xBand`, like each weekend. `fillBetween` fills the gap where one series runs above another, like "Gain on prior". `annotationLayout="auto"` lists pins under the chart when it is narrower than 40rem.
- **Cell `meta` and Cell `type="change"`.** `meta` adds a muted second line under a text cell, like "Enterprise · +18%". `change` shows a signed amount in success or danger text with a short bar sized by its share, and reads as "Up $1,501" or "Down $247".
- **DataTableColumn `hideBelow="sm"`.** Hides a column's header and cells when the table is narrower than 30rem, so a phone-width table keeps the columns that matter.
- **KpiBoard metrics take opt-in `icon`, `sparklineVariant`, `sparklineTone`, `chart[range]`, `breakdown[range]` and `rowsSubtitle`.** A card gets an icon tile and a smooth sparkline with an end dot. The chart leads with its finding and why, sets the dashed prior period under this period with the gain filled, and shades and pins the days that moved it. A breakdown BarList card sits beside the table.

### Changed

- **KpiBoard layout.** The chart now runs the full width of the block, and the table of top rows sits in a Card below it (beside the breakdown card when there is one). Card deltas use the badge look. Existing data renders without changes.
