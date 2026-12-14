### Added

- **ListView rows can be unread.** `unread` on an item draws a dot in its own lane before the leading mark, sets the title in the strong weight and starts the row name with "Unread". Once any row sets it, every row keeps the lane so titles line up.
- **NotificationsInboxScreen shows related notifications.** `related` on a notification (`{ title, items: { id, title, detail }[] }`) lists other notifications about the same thing under the open one, like "Also about Acme Logistics"; a row opens that notification.
- **ListView `detailInset`.** `detailInset="row"` starts an open detail panel at the row's own padding instead of the copy column, so a wide panel gets the row's full width on a phone. Default `"copy"` changes nothing.

### Changed

- **NotificationsInboxScreen puts what needs you first.** A Needs you group with its count leads the list (failed payments now count), the first notification that needs you opens on arrival without marking it read, and an approval asks once in its ApprovalCard, with "Needs you" and who asks when as its eyebrow. Rows show an unread dot, "Needs you" at the start of the preview, a neutral kind Badge and 24-hour times. The list and the open notification are equal halves on wide screens; below the md breakpoint the open row expands in place instead of opening a page with a Back bar. On phones, controls are 40px, the filter is a Select and the kind leads the preview.
- **ApprovalCard on a narrow card.** Below 30rem the risk Badge sits on its own line under the title, and the preview head wraps so its label sits above the target, so the title keeps the card's width.

### Fixed

- **DropdownMenu stays on screen sideways.** A one-column menu whose trigger sits near the left or right edge (an end-aligned menu on the left of a phone screen, for example) now shifts back inside the viewport with an 8px margin instead of running off it.
