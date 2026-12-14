### Added

- **Alert takes a `detail` block on page placement.** One node between the body and the actions, in an inset box on the tinted fill, such as a kit ListView of the steps behind the problem. Inline Alerts ignore it.
- **CustomerDetailScreen data for the Overview story.** Optional `activity[].invoiceId`, `invoices[].cause`, `invoices[].next`, `customer.tenure` and `customer.nextRenewal.daysLeft`.

### Changed

- **ListView rows that do nothing stay still.** A row gets the hover wash and the press shrink only when a click on it opens (drill), selects or expands it. Read-only lists, such as activity, contacts or billing facts, no longer look clickable. Row buttons, switches and the keyboard focus ring are unchanged.
- **CustomerDetailScreen opens with why the account owes money.** Overview starts with a warning Alert about the oldest overdue invoice (its cause, the steps already taken and the next one), then Recent activity and Billing details. The rail is one Account Card (owner, next renewal with days to go, tags, quick actions in a row), then Contacts and Notes. The header is one PageHeader with its own breadcrumb and avatar. Balance due drops its Overdue badge; Lifetime value says how long they have been a customer. A past-due account's page Alert shows on every tab but Overview, where the story tells it.
