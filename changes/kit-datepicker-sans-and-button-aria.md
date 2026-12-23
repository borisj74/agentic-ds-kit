### Changed

- **Date pickers show dates in the same font as other fields.** `DatePicker`, `DateRangePicker` and `DateTimePicker` now use `--font-sans` with tabular digits instead of Geist Mono, including the typed start and end fields in `DateRangePicker`.

### Fixed

- **Date picker triggers match the text size of `Input` and `Select`.** They inherited the page's font size (often 16px). They now use the shared control size for `sm`, `md` and `lg`.
- **`Button` no longer drops `ariaLabel` when it has visible text.** A label such as `ariaLabel="Approve 2027 USD renewal"` on an "Approve" button now reaches screen readers. If you already pass both, check that the label includes the visible text (WCAG 2.5.3).
- **Buttons in `AgentTree`, `AgentFleet` and `AgentChatWorkspaceScreen` say what they act on.** Approve, Retry, Review and All now have names such as "Review migrate" for screen readers.
