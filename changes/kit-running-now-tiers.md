### Changed

- **RunningNow puts exceptions first.** Agents that need you or failed come first, each as a chip with a kit Badge ("Needs you", "Failed"). Running agents fold into one quiet line of name and clock with one spinner, and their activity shows in a kit Tooltip. Below 30rem, and always in `layout="stack"`, the activity moves under the name. The sort (waiting, failed, running) happens inside the component and keeps your order within each group.
- **RunningNow running icons are neutral.** The spinner uses `text.fgSubtle` in place of the brand info colour, and only rows that arrive live animate in.
- **RunningNow fills its container.** The strip is no longer as wide as its chips. The heading reads "Running now · 5" in the sans face, and "View all" sits on the label line whenever `onShowAll` is set.
- **RunningNow `onStop` reaches running agents in the quiet line.** Each one gets an icon-only Stop after its clock, named "Stop <name>".
