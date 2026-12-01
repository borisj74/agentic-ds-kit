### Added

- **PricingPlans and Plans have a wide layout.** `layout="wide"` puts one plan per row, with name, price and CTA beside the features in two columns. It falls back to the stacked cards when the plans are narrower than `--grid-breakpoint-md`. `layout="stacked"` stays the default.
- **PricingPlans plans can have an icon and a features lead.** `icon` puts a decorative Lucide icon on a small neutral tile before the plan name. `featuresLead` adds one plain line above the features, such as "Everything in Starter, plus".
- **PricingPlans and Plans take `recommendedLabel`.** It renames the recommended plan's Badge, for example to "Most popular". The default is still "Recommended".

### Changed

- **PricingPlans reads each price as one phrase.** Screen readers now hear the plan, price, unit and billing together, for example "Pro: $24 per seat per month, billed yearly, save 17%". The visible unit and billing line are hidden from screen readers so nothing is read twice.
- **PricingPlans highlights only one recommended plan.** If more than one plan is marked `recommended`, only the first is highlighted and gets the solid CTA, and a warning appears in development.
