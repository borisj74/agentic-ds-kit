### Added

- **KitLabels `chatFollowupPlaceholder`.** Chat's composer reads "Ask a follow-up" once the thread has messages. A `placeholder` you pass still wins in every state.

### Changed

- **Chat answers read like a short report.** The header is grey with a divider under it (no brand band), the thread has more room (24 padding and 24 between exchanges), and answers lose the blue dot beside them. The lead sentence is 16/24 on wide panels and 14 in a narrow panel (under 30rem, like a 390 phone sheet). The chart part is flush with the text edge under Chat's own title and range row, 128 tall with the latest point marked. Follow-ups are plain outline pills with no icon, and sources carry a file icon with no rule above them. The context Tag now sits under the footer divider with the input. Pass parts as metrics, chart, table, sources, followups to read top to bottom.
- **Tag corners are 4px (`--radius-sm`), up from 2px.** Every Tag size, including Chat's context Tag. Badge keeps its 2px corner.
- **Chat parts arrive in order.** When an answer arrives live, its parts follow the text one short step apart. Nothing moves on first load or under reduced motion.
