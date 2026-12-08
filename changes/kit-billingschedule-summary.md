### Added

- **BillingSchedule has a summary view.** `view="summary"` shows the first `limit` charges (default 3, upcoming first) in two columns, charge with its status and date, then amount, so it fits a half-width Billing card. `onViewAll` adds View all (ghost) to the header. Loading keeps the header with `limit` Skeleton rows, a load error is the Table's LoadError with Try again, and no charges shows a kit Empty, all inside the same card.
- **The BillingSchedule docs page shows an edit flow.** The pencil on a scheduled row opens a kit Drawer (Charge date, Amount, Apply to for a split fee), and Skip this month asks once in a kit AlertDialog. It is built only from kit components, so you can copy it into your app.

### Changed

- **The settings pattern uses the BillingSchedule component.** Its billing schedule card is now `<BillingSchedule view="summary">`, so `npx agentic-ds-kit add settings` no longer copies the billing-schedule pattern.

### Deprecated

- **The billing-schedule pattern is deprecated; use the BillingSchedule component.** Pick `view` full, nextOnly, failed or summary, and open your own kit Drawer from `onEditCharge` to edit a charge (the docs page has an example). The pattern will be removed in the next minor release. Until then a copied pattern warns once in the console outside production.

### Fixed

- **`review` no longer suggests a deprecated pattern.** The pattern-fits warning skips patterns whose contract is deprecated, so a file built from kit pieces isn't pointed at a pattern that is going away.
