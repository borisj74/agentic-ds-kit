### Changed

- **IncidentTimelineScreen says where the incident stands.** The header line reads SEV-1, status, "Open 44m · started 02:14", owner, and the start time no longer repeats under the Timeline title. The impact strip is one divided row (two by two on a phone) whose hints no longer repeat their own number. The Timeline Card reads "10 events, newest first" and has an actor filter (All, Agent, People, System, with counts) above the feed; the phase markers always stay. The Affected tab shows its customer count, groups rows by status with the status said once in the group header, and ends with how many more customers there are. An event's detail shows Who, When with the time since the incident started (+24m), and Phase in the status words. The screen no longer passes className to kit components.
- **IncidentTimelineScreen opens events in place.** An event's chevron opens who, when, phase, the tool call, logs and payload in a row under it on the timeline, one at a time, instead of a Drawer. The proposal row opens in place with an outline Review proposal that opens the ApprovalCard in the Drawer.

### Added

- **IncidentTimelineScreen `detail.logsTotal`.** When an event's `logs` show only some lines, `logsTotal` titles them "Logs · 3 of 1,204"; without it the title reads "Logs · 3 lines".
- **IncidentTimelineScreen Show all affected.** When there are more affected customers than rows, Show all under the Affected list calls `onAction("show-all-affected")`.
- **IncidentTimelineScreen `affectedTotals`.** `{ amount, byStatus }` for all affected customers, since `affected` holds only the largest rows. It adds the status counts line ("386 not sent · 0 retrying · 0 recovered · 0 declined"), each status group's "Largest N of M", and the amount in "378 more · $237,650".
- **ActivityFeed `expanded` for variant="agent".** `{ id, content } | null`: steps open in place, one at a time, with the page owning the state. Left out, each step keeps its Open button; `null` turns Open into a chevron toggle (named Open plus the sentence, with `aria-expanded` and `aria-controls`) with none open; `{ id, content }` shows content under that step's copy.
