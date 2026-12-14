### Added

- **ListView rows can be unread.** `unread` on an item draws a dot in its own lane before the leading mark, sets the title in the strong weight and starts the row name with "Unread". Once any row sets it, every row keeps the lane so titles line up.
- **NotificationsInboxScreen shows related notifications.** `related` on a notification (`{ title, items: { id, title, detail }[] }`) lists other notifications about the same thing under the open one, like "Also about Acme Logistics"; a row opens that notification.
