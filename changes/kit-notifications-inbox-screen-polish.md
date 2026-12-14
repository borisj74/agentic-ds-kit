### Added

- **ListView rows can be unread.** `unread` on an item draws a dot in its own lane before the leading mark, sets the title in the strong weight and starts the row name with "Unread". Once any row sets it, every row keeps the lane so titles line up.
- **NotificationsInboxScreen shows related notifications.** `related` on a notification (`{ title, items: { id, title, detail }[] }`) lists other notifications about the same thing under the open one, like "Also about Acme Logistics"; a row opens that notification.
- **ListView `detailInset`.** `detailInset="row"` starts an open detail panel at the row's own padding instead of the copy column, so a wide panel gets the row's full width on a phone. Default `"copy"` changes nothing.
