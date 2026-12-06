# Step 1 plan: PricingPlans "Ledger" props

Status: **plan, answers in (Dec 6).** Nothing is built yet. Boris answered the questions; the decisions are folded in below and listed at the end.

Source: Paper file "Nistha Playground", page "Updated Components", PricingPlans row. The picked boards are "A Ledger" at 960 and 390, light and dark (picked Dec 6). The Kit gaps note on the row's audit board lists the same gaps.

## Goal

PricingPlans can show what each plan holds as a ledger, not only as a feature list:

- limits with numbers in one right column
- what the plan does not include
- the apps it connects to, as logos
- long feature lists folded behind "All N features"

All new props are optional. Without them PricingPlans renders as today, except the billed line (see "Billed line" below). `Plans`, `BillingSettings` and current apps need no change.

Dropped from the board by decision: the fit Meter, the seats total line, and the 390 picked-plan panel.

## What the board shows, mapped to the kit

| Board piece | Kit piece | New? |
| --- | --- | --- |
| Monthly / Yearly switch, savings word | SegmentedControl, `savingsLabel` | no |
| Plan name, icon, Recommended, Current plan | Badge, `icon`, `recommended`, `current` | no |
| Price | NumberTransition | no |
| Billed line | text, now only "Billed yearly" or "Billed monthly" | changed |
| Fit line ("Fits your 3 workspaces, room for 2 more") | `fit`, words only | no |
| Limit rows: icon, label, mono value on the right | `dl` in PricingPlans, Lucide icon, `type.family.mono` | new prop `limits` |
| Not-included rows | Lucide `Minus` rows in subtle text, under a neutral kit Badge "Not included" | new prop `notIncluded` |
| "Connects" and logo tiles | logo item shape from **LogoStrip** (`{ name, src?, logo? }`); count as a neutral kit Badge "5 of 8" | new props `integrations`, `integrationsTotal` |
| "All 14 features" show/hide | kit **Collapsible** | new prop `featuresVisible` |
| 390 | TileGroup and one Button, as today | no |

No new tokens. Logo SVGs carry their own brand colours (content, not chrome).

## Contract changes (`packages/kit/contracts/pricingplans.json`)

On each plan (`PricingPlan`):

```ts
/** Limits as rows: icon, label, and a value in one right column (mono). e.g. { label: "Workspaces", value: "5", icon: "LayoutGrid" } */
limits?: { id?: string; label: string; value: string; icon?: KitIcon }[];
/** Things this plan does not include, after the features, under a neutral "Not included" Badge. */
notIncluded?: string[];
/** Apps this plan connects to, as logos. Same item shape as LogoStrip. */
integrations?: { name: string; src?: string; logo?: ReactNode }[];
/** Total apps in the catalogue: the count Badge reads "5 of 8". Without it the Badge reads "5". */
integrationsTotal?: number;
```

On the root (`PricingPlansProps`):

```ts
/** Features shown before the rest fold into a kit Collapsible "All N features". Default: all. */
featuresVisible?: number;
```

Contract prose updates: `intent`, `contains` (+ `collapsible`), `tokens` (only what the build uses), and the `a11y` lines below. `doNotUseWhen` stays: usage against a limit is still UsageMeter.

## Words

Per answer 4, the new short words are kit Badges (neutral, sm), not plain text and not label props:

- "Not included" heads the not-included rows.
- The connects count ("5 of 8") sits after the "Connects" line.

The component writes these words in English, like "Current plan" today. Tag is not used: Tag is for labels the user applies or removes; these are set by the system, which is Badge.

## Billed line

Per answer 5, the line under the price says only "Billed yearly" or "Billed monthly". The "· save N%" part goes. Savings are said once, by `savingsLabel` next to the switch. The spoken price phrase drops "save N%" too: "Pro: $20 per seat per month, billed yearly".

This touches every PricingPlans today, so it gets its own line under `### Changed` in the changes file.

## Behaviour per layout

- **stacked**: name and price, billed line, fit line, CTA, then limits, features (with Collapsible), not included, connects. Limits come first because they differ most between plans.
- **wide**: same order. Limits and features share the right column, two columns as today.
- **below 30rem**: TileGroup and one Button, unchanged.

## Accessibility

- Limits are a `dl`: label in `dt`, value in `dd`. Icons are `aria-hidden`.
- Not-included is its own list named "<Plan> does not include", so it is never read as included. The Badge is its visible heading.
- Each logo is named by `name` (img `alt` or an accessible name). The group is named "<Plan> connects, 5 of 8".
- Collapsible keeps its own button semantics. The first `featuresVisible` items stay in the list; the rest are in the panel, in the same order.

## Files

- `packages/kit/contracts/pricingplans.json`, `packages/kit/contracts/index.json` (intent line)
- `packages/kit/ui/PricingPlans/PricingPlans.types.ts`, `PricingPlans.tsx`, `PricingPlans.module.css`
- `app/components/PricingPlansDoc.tsx`: one Ledger demo next to today's demo
- `packages/kit/test/invoice-plans-usage.test.mjs`: limits `dl`, not-included list name and Badge, connects Badge count, Collapsible count, billed line words, and no other change when the new props are absent
- `changes/feat-pricingplans-ledger.md`: `### Added` (the props) and `### Changed` (billed line)
- `lib/kit-prompt-catalog.json` and `docs/questions.md` if the generators pick up the contract change
- No change to `Plans` or `BillingSettings`.

Branch `feat/pricingplans-ledger` from `main`, one PR. Lint, both `tsc --noEmit` runs, build, test, Jev token gate, `npx agentic-ds-kit review` on the changed files. After it ships, redraw the Paper boards from the docs page so Paper matches the code (no Meter, no total line, no 390 panel).

## Mismatches between the board and the kit (code wins)

- Collapsible puts a ChevronRight before its title. The board drew a ChevronDown after it. The build uses Collapsible as it is.
- The board strokes the Minus icon with `line.strong`. The build uses `icon.muted`.

## Decisions (Boris, Dec 6)

1. Props: yes. Final set is `limits`, `notIncluded`, `integrations`, `integrationsTotal`, `featuresVisible`.
2. Keep both limits and features: yes.
3. Fit stays words: yes.
4. New words: kit Badge (or Tag). Badge chosen, see "Words".
5. Billed line says only "Billed yearly" / "Billed monthly". No total line, so no `seats` prop.
6. Meter removed, so no `usage` prop.
7. No 390 picked-plan panel.
8. Reuse LogoStrip's logo shape: yes.

## Matched to the Paper board (Boris, Dec 6)

After the first build Boris asked for the code to match the A Ledger board. This replaces "Words", "Behaviour per layout" and "Mismatches" above where they differ:

- Card order: name and tagline, price and billed line, CTA, then limits, connects, features. Each ledger part starts with a hairline; 16 between parts, 8 inside one.
- Connects count is mono muted text ("5 of 8"), not a Badge. Not-included rows sit right after the included rows, with no "Not included" Badge.
- The fold is a small ghost neutral Button, "All N features" with a ChevronDown after it, not a Collapsible. N counts included and not-included rows.
- Price is title size (32). `savingsLabel` is muted and sits before the switch.
- Kept from Boris's answers: no Meter, no yearly total line ("Billed yearly" only), no 390 panel.
