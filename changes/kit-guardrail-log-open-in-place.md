### Changed

- **GuardrailLog opens hits in place, with no Drawer.** A row expands where it sits (one at a time, `aria-expanded`, Up and Down between rows) to show what the agent tried, a − / + diff for rewritten hits, the rule, its owner, Open the run and Request override. Request override opens the reason form in the same item, and Submit request still confirms in an AlertDialog. `selectedId` / `onSelect` now name the open item. The verdict Badge sits in a fixed lane beside the text, the time sits on the right with a chevron, and on a phone-width card the Badge and time share the top line.
- **GuardrailLog's summary line no longer names the time window** ("2 blocked · 2 rewritten · 1 flagged"), because the Time chip already says it. This applies to compact too.
