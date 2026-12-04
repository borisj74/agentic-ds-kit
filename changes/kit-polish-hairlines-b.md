### Fixed

- **ActivityFeed's list frame is visible.** Its list and loading frames used `--border-subtle`, which is the subtle fill colour, so the edge almost disappeared against the card. They now use `--border-faint`, like every other card frame.

### Changed

- **Every kit border uses semantic tokens.** Border, outline and inset-ring colours in the remaining 31 components (Button, Badge, Link, FilterButton, Command, the cards, documents and screens) now use `--border-faint` and `--border-strong` instead of the primitive `--line-default`, `--line-strong` and `--line`. Both resolve to the same colour in every theme, so nothing else looks different. A theme that sets `--border-faint` now reaches them.
