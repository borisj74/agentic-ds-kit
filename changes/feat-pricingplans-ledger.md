### Added

- **PricingPlans can list what each plan holds as a ledger.** New optional plan fields: `limits` (rows with the value in one right column, mono), `integrations` with `integrationsTotal` (40px logo tiles in the outline Button surface after "Connects" and a mono count such as "5 of 8"; same `{ name, src?, logo? }` shape as LogoStrip), and `notIncluded` (rows with a Minus in subtle text after the included features). The card reads name, price, CTA, then limits, connects and features, each after a hairline. New `featuresVisible` shows the first feature rows and folds the rest behind a small "All N features" Button. Without these props the cards show as before.

### Changed

- **PricingPlans cards say only "Billed yearly" or "Billed monthly".** The "· save N%" part is gone from each card and from the spoken price; `savingsLabel` says the saving once.
- **PricingPlans `savingsLabel` sits before the Monthly / Yearly switch in muted text**, no longer green after it.
- **PricingPlans prices are larger (title size) and the card spacing is 16 between parts.**
