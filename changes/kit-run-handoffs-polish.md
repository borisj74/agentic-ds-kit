### Added

- **RunHandoffsScreen: `RunHandoff.detail` for the decision card.** Give the needs-you handoff `detail: { title, description, action }` and the screen shows it as a compact ApprovalCard above the lanes. No detail, no card.

### Changed

- **RunHandoffsScreen puts the decision first.** The handoff that needs you shows as a compact ApprovalCard (Reject and Approve) at the top of the page, and its Approve is the page's one solid primary. After Approve or Reject the card shows its resolved row. The needs-you table row keeps its highlight and Needs you badge but no longer carries its own Reject and Approve.
- **RunHandoffsScreen header.** Runs breadcrumbs replace All runs in the … menu, the status line says what the run waits for ("Waiting for you to approve the deploy · 6 of 9 steps done"), and Copy run link and Stop run (Square icon) are md outline buttons. Below 40rem Copy run link folds into the … menu.
