### Added

- **PricingPlans can list what each plan holds as a ledger.** New optional plan fields: `limits` (rows with the value in one right column, mono), `notIncluded` (rows under a neutral "Not included" Badge), and `integrations` with `integrationsTotal` (logo tiles after "Connects" and a count Badge such as "5 of 8"; same `{ name, src?, logo? }` shape as LogoStrip). New `featuresVisible` folds the rest of a long feature list into a kit Collapsible, "All N features". Without these props PricingPlans renders as before.

### Changed

- **PricingPlans cards say only "Billed yearly" or "Billed monthly".** The "· save N%" part is gone from each card and from the spoken price; `savingsLabel` next to the switch says the saving once.
