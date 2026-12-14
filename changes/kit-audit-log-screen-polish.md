### Added

- **Table `groupBy`.** `(row, index) => { id, label, meta? }` puts one full-width header row (`th scope="colgroup"`) before each group, like a log by day, with `meta` (like "11 events") at the end in mono. Tables without it render the same.
- **Table `expanded`.** `{ id, content }` opens one row in place: `content` renders in a full-width row right under the row whose `id` matches, sharing its quiet tint, and never makes the table wider. You own the state and the row's control (`aria-expanded`, `aria-controls`).
- **Table `rowTone` `"danger"`.** Tints each row with a problem its own words name, like a failed sign-in, half `status.dangerSubtle` over the card so muted text keeps AA contrast in light and dark.
- **AuditLogEvent `day`.** A day label shown as given, like "Today · Friday 20 November"; events with the same day group together. Left out, the day comes from `at` in UTC.

### Changed

- **AuditLogScreen opens an event in place instead of in a Drawer.** The Time button (or a card's chevron on phones) opens what changed, the request, the linked run, Copy event ID and Open resource under the row. The docs page state `drawer-open` is now `detail-open`.
- **AuditLogScreen groups events by day**, with the count in each day header, in the Table and in the phone cards. The subtitle says how many events are loaded.
- **AuditLogScreen rows are quieter.** Routine actions (Created, Updated, Approved, Denied, Ran, Signed in) use the neutral Badge tone; only Deleted, Sign-in failed and Permission changed stay loud, and a failed sign-in row is tinted. Actor shows the name only (agents keep "on behalf of"), Resource is the link only (— when there is none), and Details is never cut.
- **AuditLogEvent `when` is the clock label**, shown as given, like "14:52". The exact time stays in the time element from `at`.
- **AuditLogScreen sets no className on kit components.** Sizing lives on its own wrappers.

### Fixed

- **AuditLogScreen action Badges no longer animate into the wrong look on a filter switch.** Each row's Badge now belongs to its event, so switching All, People, Agents or System shows every Badge at rest, as on first load.
- **Button loading keeps its padding.** A loading Button with no leading icon used to give the spinner's width back out of its side padding (1px left at sm, 4px at md, 7px at lg), so the spinner and label touched the edges. It now keeps the same padding as at rest at every size, and grows by the spinner and its gap instead.
