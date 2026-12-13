### Added

- **ReviewQueueScreen items take `due: "week"`.** Items due this week group under "This week" in the queue; `ok` now means later today.

### Changed

- **ReviewQueueScreen is tidier.** The queue, page and item sit on the page with rules between them instead of boxes. The queue is grouped by due ("Due within an hour", "Later today", "This week") with counts, and each row shows priority and reason on one line. The item title is 24px with only the time-left Badge beside it; priority moves to the meta line. The issue is a page Alert whose fix is an outline button, the fields drop their Card under an "Extracted fields · 2 to check" heading, and fields to check come first. The field linked to a page highlight no longer gets a coloured start edge; its input's focus ring marks it.
- **ReviewQueueScreen on phones.** The item shows its place in the queue ("2 of 12"), the summary drops the median, inputs and footer controls are 40px, Reassign is an icon button, and Approve & post fills the footer row under "Resolve 1 issue to approve". Approve & post drops its leading icon there so its label fits on one line; wider screens keep it.
