### Added

- **Calendar KitLabels: `newEvent`, `moreOptions`, `deleteEventConfirm(title)`, `keep`, `kbdSave`, `kbdDiscard` and `dayOfWeek`.** English by default; override them through `KitLabelsProvider`.

### Changed

- **Calendar no longer opens a Drawer.** Clicking an event opens a card beside it (a kit Popover) with Edit and Delete, and Delete asks inline first. Clicking free time in Week or Day, or a day in Month, adds a draft New event in place with the title box focused: Enter saves, Escape or a click outside discards, and More options shows the full form in the same card. The Calendars list is now a Popover from its toolbar button, and its switches apply at once, so the Done button is gone.
- **Calendar Week shows one day in narrow containers.** Under 32.5rem of container width, Week shows the focused day and a SegmentedControl of the seven days (Sun 20, Mon 21) that scrolls sideways when it doesn't fit. Cards open below the event there, and in Day and List. The value is a literal in the `@container` query, because container conditions can't read custom properties and no `--grid-breakpoint-*` token is that size.
- **Calendar looks quieter.** Events show their tone only as a subtle fill (no outlines, no dashed edges on multi-day events), times are muted, the Week header marks today, today's column and the now line use the primary colour, the empty all-day row is shorter, Month day numbers and weekday names line up on the left, Week and Day event blocks have no ring and sit 2px in from their time slot on the top and sides (and from an overlapping neighbour), and a Month pill or List row with an open card gets a 1px primary ring.
