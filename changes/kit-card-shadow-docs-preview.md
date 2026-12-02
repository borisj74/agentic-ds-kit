### Changed

- **Card and card frames rest on a subtle shadow.** Card, Scorecard, InsightCard, DataTable, DataGrid and the framed charts now use `--shadow-xs` under their border, so a card lifts off the page. This changes a shared default on purpose: the shadow is decorative and the border still marks the edge in both themes. A framed piece inside a Card drops its own shadow, a plain Scorecard has none, and overlays keep their elevation.
