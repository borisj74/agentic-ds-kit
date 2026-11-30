### Added

- **NotificationsInboxScreen.** The seventh screen: every notification on one page. It has an app SideNav (Inbox active with the unread count; in a Drawer below `--grid-breakpoint-md`) and a PageHeader with the count line ("12 unread · 3 need you"), Mark all read and a Notification settings button. The filters are an All / Needs you / Mentions / Agents / Billing SegmentedControl with counts, a search Input and an Unread only Switch. Below them a ListView groups the notifications by day (Today, Yesterday, Earlier). Each row has an icon or the person's Avatar, the title, a one-line preview with Unread and Needs you in words, the time, a kind Badge and a row menu (Mark read or unread, Snooze until tomorrow, Mute the agent, Archive). The open notification sits beside the list, and you act on it in place:
  - **Approval:** an ApprovalCard with Approve and Deny.
  - **Failed run:** a danger Alert and Open run (Run / Handoffs).
  - **Plan:** the summary and steps, with Review plan (Plan review).
  - **Payment failed:** a danger Alert and Open the customer (Customer detail).
  - **Mention:** the CommentThread with a reply box.

  A kit Toast says what changed. Below `--grid-breakpoint-md` a row opens the notification as the page, with Back. Props: `notifications`, `selectedId`, `onSelect`, `filter`, `onFilterChange`, `onAction` (`(action, id?, value?)`, where `value` is the reply text), `onNavigate`, `workspace`, `user`, `loading`, `empty`, `className`. Docs at `/screens/notifications-inbox` with Default, Detail open, Loading, All caught up, Needs you and Filtered empty states.

### Changed

- **MCP `list_components` summary rows are shorter.** Each row's `purpose` is now the first sentence cut at 80 characters (was 100), so the default answer stays under 30 KB as the catalog grows. `get_component` still returns the whole purpose.
- **Screen docs: Detail open state.** A screen contract's `states.page` may list `detail-open`, and the docs preview offers it.

### Fixed

- **CustomerDetailScreen accessibility notes name things in words.** The contract's a11y lines no longer use `<main>`, `<customer>` and `<invoice>` placeholders, which showed up blank where the text is read as HTML. They now give examples like "More actions for Acme Logistics".
