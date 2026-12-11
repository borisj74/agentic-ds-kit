### Added

- **Avatar `kind="agent"`.** Draws a Bot icon in the neutral circle for an AI agent; the name stays the accessible name. Default `kind="person"` is unchanged.
- **ApprovalCard `variant="callout"`.** A caution box for WorkBoard waiting cards: the question, the command in mono without a prompt, and small Deny (Esc) and Approve (Check, ⌘⏎). `default` and `compact` are unchanged.
- **TaskBoard live cards and stacked columns.** Cards take `meta` (a line under the title), `body` (an interactive slot that never nests in the card's button) and `tone: "danger"`; `assignee` takes `tone` and `kind` for its Avatar. `narrow="stack"` stacks columns full width below 40rem; the default still scrolls sideways.
- **WorkBoard agent fields.** Tasks take `agent`, `approval` and `handoff`, with `onApproveTask`, `onDenyTask` and `onRetryTask`. Live cards show what an agent is doing, its progress, a failure with Retry, an approval in place, a handoff or its result.

### Changed

- **WorkBoard looks like the B Live cards board.** People avatars use the neutral tint, columns stack full width on narrow screens instead of scrolling, and with agents on the board the lead reads e.g. "8 tasks · 1 needs you · 1 failed · 4 agents on the board". The detail drawer and all existing props work as before.
