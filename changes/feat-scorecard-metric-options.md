### Added

- **Scorecard metric-card options.** `icon` with `iconAppearance` (`plain` or `tinted`) puts a glyph before the label. `deltaAppearance="badge"` sets the delta on its tone's soft fill. `sparklineVariant="area"` adds a fill under the line. `sparklineTone="trend"` colours the line and fill from the same rule as the delta, so a down trend turns both red and a rising cost with `goodWhen="down"` reads Worse in both. Defaults are unchanged.
- **Delta `appearance="soft"`.** A trend chip on the tone's subtle fill at Badge height, keeping the arrow, sign and Better/Worse. `resolveDeltaTone` and `scorecardTrendTone` are exported so other pieces can colour by the same rule.
