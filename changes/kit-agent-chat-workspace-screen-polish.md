### Added

- **AgentChatWorkspaceScreen context takes `balance`, `restAmount` and `paymentHistory`.** All optional: the overdue balance as the case file's lead figure, the amount of its "N more" invoice row, and a payment story (`summary`, `note`, and 12 `months`, January first, each `"paid"`, `"late"` or `"upcoming"`) drawn as a 12-cell strip whose cells name their month and status to screen readers. New types `AgentChatWorkspacePaymentHistory` and `AgentChatWorkspacePaymentMonth`.

### Changed

- **Breaking: AgentChatWorkspaceScreen's right panel is the customer's case file, and `AgentChatWorkspaceContextTab` drops `"invoices"`.** The tabs are Case (`"customer"`) and Run log (`"run-log"`). Case shows the balance, the payment story, the three oldest overdue invoices with the rest in one row and All N (`onNavigate("invoices")`), then the `customer` rows as facts. Apps that pass `contextTab="invoices"` must switch to `"customer"`. Below `--grid-breakpoint-md` the panel opens from Case file.
- **AgentChatWorkspaceScreen says what waits for you.** The subtitle reads "Collections agent · Plan waiting for your OK" while a draft plan has a step that needs approval. Copy chat link stays a Button and All agents moves into one ⋯ menu. Chat rows show a neutral avatar, the time beside the title and the last line alone. The thread gets a removable context chip, and the case file panel is `--layout-rail` wide.
- **AgentPlan without lanes reads "1 needs approval", and an approval step shows one badge.** A step with the Approval Badge names its risk in words on its tool line ("· Medium risk") instead of a second Badge. Other steps keep their risk Badge. Plans with lanes are unchanged.
- **ShimmerText takes its colour and line height from its parent.** A running word now matches the line it sits in. `size` still sets the font size. In ThinkingAnimation, TerminalStream, KnowledgeSources, ContextWindow, ParallelAttempts and RunCost the running word was primary text on a 24px line; it now takes its line's secondary colour and height, like the idle word.

### Fixed

- **Chat `embedded` no longer cuts off the composer's focus ring.** The panel clips with a margin as wide as the ring, so the ring shows in the host's padding. Layout is unchanged.
- **AgentPlan's footer note no longer squeezes into a narrow column beside the actions.** When the footer is too narrow for both, the note moves to its own row above Deny and Approve plan.
