### Added

- **CommentsPanel rows can lead with people.** Threads take optional `lastAuthor`, `participants` and `anchor`: the row shows who wrote last with the time, the line reference in mono before the title, and an AvatarGroup beside the count. Threads without them still show title, preview and "3 comments · time".
- **CommentsPanel sort menu.** Pass `sort` and `onSortChange` to get an icon-only "Sort threads" menu beside the filter (Newest first, Oldest first, Invoice order). The panel doesn't reorder threads, so pass them already sorted.

### Changed

- **CommentsPanel polish.** The Drawer opens at `md` (384) instead of `sm`. The docked header drops its icon and "N open" (the trigger Badge, the filter and the Drawer description keep the counts). Previews use body size, rows are split by a hairline, and the open thread's meta line says "Open" only to screen readers. Threads that arrive while the list is open rise in once.
