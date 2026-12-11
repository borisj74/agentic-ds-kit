### Added

- **BarChart can draw a dashed reference line.** Pass `referenceLine={{ value, label, overTone? }}` (the same shape as LineChart's) for a daily pace or a budget. With `overTone: "warning"`, bars over the line turn the warning colour and the rest a neutral grey, and each bar past it says so in its name. Off by default; existing charts are unchanged.
