### Added

- **InvoiceAdjustment block.** An agent's proposed credit note, marked up on the issued invoice it changes: removed lines struck through, added lines tinted and the totals before and after, beside why the agent proposes it with numbered evidence, what issuing it changes for the balance, refunds and tax, and Reject / Edit / Issue credit note. Category Billing.

### Changed

- **InvoiceDocument can show a redline.** Opt-in `change: "removed" | "added"` on a line, and `subtotalBefore`, `taxBefore` and `totalBefore` to show earlier values struck through before the new ones. Without them InvoiceDocument looks the same as before.
