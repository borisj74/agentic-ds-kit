### Changed

- **BillingSchedule load errors use the kit LoadError.** In `full`, `failed` and `nextOnly`, a load error is now the same LoadError with Try again that `summary` already used: inside the Table for the charge views, in the card body for `nextOnly`. It replaces the danger Alert with Retry. Pass `error` as what failed, like "Couldn't load charges."; the per-view Alert titles are gone. The failed-payment Alert is unchanged.
- **Behavior change: PricingPlans "Choose a plan" default removed.** `title` has no default now. Leave it out and PricingPlans renders no h3 and no section name, for use under a heading of your own; pass `title="Choose a plan"` to keep the old heading. Plan names follow the title so headings never skip a level: h4 under a title, h3 without one.
- **Drawer `description` takes a ReactNode.** Strings work as before and stay the dialog's aria-describedby. Rich content (a count and a Button, say) renders as is and is not read as the description.
- **NotificationStack's narrow Drawer puts Mark all read in the Drawer description,** beside the unread count, instead of in a bar above the list. Only the count describes the dialog.

### Deprecated

- **Plans `plansTitle` is no longer rendered.** Plans now shows one block title, its own h2, and passes no title to PricingPlans. The prop is kept so existing code still compiles.

### Fixed

- **Plans no longer shows two headings.** The nested "Choose a plan" h3 under the Plans h2 is gone.
