### Added

- **Scorecard footer.** Pass `footer` for a divider and Card's footer row: a link that says where it goes (`type: "link"`), or an outline sm Button with an optional icon action on the left (`type: "action"`). The footer is not drawn on a clickable Scorecard.
- **Scorecard line styles.** `sparklineCurve="smooth"` rounds a plain or area sparkline, and `sparklineMarker` puts a dot with a soft ring on the latest point, in the line's tone.
- **Scorecard chart summary.** `sparklineSummary` gives the sparkline a text summary (role img). Without it the chart stays decorative, and a sparkline with no delta, hint or summary warns in development.
