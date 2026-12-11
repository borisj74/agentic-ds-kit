### Added

- **BarChart can draw a dashed reference line.** Pass `referenceLine={{ value, label, overTone? }}` (the same shape as LineChart's) for a daily pace or a budget. With `overTone: "warning"`, bars over the line turn the warning colour and the rest a neutral grey, and each bar past it says so in its name. Off by default; existing charts are unchanged.
- **Table columns can be compact.** Set `compact: true` on a column to let it fit its content instead of keeping the 12rem minimum text columns get, so a date or a status Badge fits in a narrow card. Off by default; existing tables are unchanged.
- **Card badges can sit on the title line.** Set `badgeInline` to put the `badge` right after the title instead of under it; it wraps under the title when the line is too narrow. Off by default; existing cards are unchanged.

### Changed

- **UsageBilling puts the bill first.** The next invoice estimate now leads, beside the AI credits it depends on: the total, a bar per line and where the total is heading. The other limits sit beside the invoices, now a kit Table with a status Badge and a Download icon per row that stacks on narrow screens, and the plan closes the block as a slim strip with Upgrade on top when narrow. The AI credits card shows how far over the limit you are, the categories in one line and the days past your daily pace in the warning colour, without its own alert or footer.
- **UsageBilling `upcoming` takes a forecast and line bars.** Add `forecast` for the "At this pace, about: …" line, `value` and `tone` (`brand`, `danger`, `neutral`) on each line to draw its bar, and `taxValue` for the tax row's bar. All optional: without them the estimate shows the total and rows without bars.
- **UsageBilling `allowance.title` is optional.** It defaults to "AI credits"; callers that pass a title see it unchanged.
