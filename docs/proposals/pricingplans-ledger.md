# Step 1 plan: PricingPlans "Ledger" props

Status: **built (PR 476, Dec 6).** Boris answered the questions, then asked for the code to match the A Ledger board. The sections below describe the code as built; the decisions and the board match are listed at the end.

Source: Paper file "Nistha Playground", page "Updated Components", PricingPlans row. The picked boards are "A Ledger" at 960 and 390, light and dark (picked Dec 6). The Kit gaps note on the row's audit board lists what shipped and what is still open.

## Goal

PricingPlans can show what each plan holds as a ledger, not only as a feature list:

- limits with numbers in one right column
- what the plan does not include
- the apps it connects to, as logos
- long feature lists folded behind "All N features"

All new props are optional. Without them PricingPlans renders as before, except the billed line, the savings label and the spacing (see "Billed line" and "Other changes" below). `Plans`, `BillingSettings` and current apps need no change.

Dropped from the board by decision: the fit Meter, the seats total line, and the 390 picked-plan panel.

## What the board shows, mapped to the kit

| Board piece | Kit piece | New? |
| --- | --- | --- |
| Monthly / Yearly switch, savings word | SegmentedControl, `savingsLabel` (muted, before the switch) | changed |
| Plan name, icon, Recommended, Current plan | Badge, `icon`, `recommended`, `current` | no |
| Price | NumberTransition, title size (32) | changed |
| Billed line | text, now only "Billed yearly" or "Billed monthly" | changed |
| Fit line ("Fits your 3 workspaces, room for 2 more") | `fit`, words only | no |
| Limit rows: icon, label, mono value on the right | `dl` in PricingPlans, Lucide icon, `--font-mono` | new prop `limits` |
| Not-included rows | plain rows with a Lucide `Minus` in subtle text, right after the included rows | new prop `notIncluded` |
| "Connects" and logo tiles | logo item shape from **LogoStrip** (`{ name, src?, logo? }`) in 40px tiles on the outline Button surface; count as mono muted text "5 of 8" | new props `integrations`, `integrationsTotal` |
| "All 14 features" show/hide | small ghost neutral kit Button with a ChevronDown after the label | new prop `featuresVisible` |
| 390 | TileGroup and one Button, as before | no |

No new tokens. Logo SVGs carry their own brand colours (content, not chrome).

## Contract changes (`packages/kit/contracts/pricingplans.json`)

On each plan (`PricingPlan`):

```ts
/** Limits as rows: icon, label, and a value in one right column (mono). e.g. { label: "Workspaces", value: "5", icon: "LayoutGrid" } */
limits?: { id?: string; label: string; value: string; icon?: KitIcon }[];
/** Things this plan does not include: plain rows with a Minus icon, right after the included features. */
notIncluded?: string[];
/** Apps this plan connects to, as logos. Same item shape as LogoStrip. */
integrations?: { name: string; src?: string; logo?: ReactNode }[];
/** Total apps in the catalogue: the mono count reads "5 of 8". Without it the count reads "5". */
integrationsTotal?: number;
```

On the root (`PricingPlansProps`):

```ts
/** Feature rows shown before the rest fold behind a small ghost Button, "All N features". Default: all. */
featuresVisible?: number;
```

Contract prose updates: `intent`, `contains`, `tokens` (only what the build uses), and the `a11y` lines below. `doNotUseWhen` stays: usage against a limit is still UsageMeter.

## Words

The new short words are plain text written by the component in English, like "Current plan":

- "Connects" heads the logo tiles, with the count after it in mono muted text ("5 of 8").
- "All N features" / "Fewer features" is the fold Button's label. N counts included and not-included rows.

Not-included rows have no heading word; the Minus icon and subtle text set them apart, and their list name says what they are.

## Billed line

Per answer 5, the line under the price says only "Billed yearly" or "Billed monthly". The "· save N%" part goes. Savings are said once, by `savingsLabel`, which is muted and sits before the switch. The spoken price phrase drops "save N%" too: "Pro: $20 per seat per month, billed yearly".

This touches every PricingPlans, so it gets its own line under `### Changed` in the changes file.

## Other changes

- `savingsLabel` is muted text before the Monthly / Yearly switch, no longer green after it.
- Price is title size (32). Card spacing is 16 between parts, 8 inside one.

## Behaviour per layout

- **stacked**: name, tagline and fit line, price and billed line, CTA, then limits, connects, features (included rows, then not-included rows, then the fold Button). Each ledger part starts with a hairline.
- **wide**: same order. Limits, connects and features share the right column; the first part there has no hairline.
- **below 30rem**: TileGroup and one Button, unchanged.

## Accessibility

- Limits are a `dl`: label in `dt`, value in `dd`. Icons are `aria-hidden`.
- Not-included is its own list named "<Plan> does not include", so it is never read as included.
- Each logo is named by `name` (img `alt` or an accessible name). The list is named "<Plan> connects, 5 of 8"; the visible "Connects" head is `aria-hidden`.
- The fold Button has `aria-expanded` and `aria-controls` pointing at the features. Rows keep their order when unfolded.

## Files

- `packages/kit/contracts/pricingplans.json`, `packages/kit/contracts/index.json` (intent line)
- `packages/kit/ui/PricingPlans/PricingPlans.types.ts`, `PricingPlans.tsx`, `PricingPlans.module.css`, `index.ts`
- `app/components/PricingPlansDoc.tsx`: the Ledger is the main preview, with a "Features only" variant; docs-only Stripe, Gmail and Salesforce logos in `app/components/logos/`
- `packages/kit/test/invoice-plans-usage.test.mjs`, `plans.test.mjs`: limits `dl`, not-included list name, mono connects count, fold count and order, billed line words, savings position, and no other change when the new props are absent
- `changes/feat-pricingplans-ledger.md`: `### Added` (the props) and `### Changed` (billed line, savings label, price size and spacing)
- `lib/kit-prompt-catalog.json`, regenerated from the contract
- No change to `Plans` or `BillingSettings`.

Branch `feat/pricingplans-ledger` from `main`, one PR. Lint, both `tsc --noEmit` runs, build, test, Jev token gate, `npx agentic-ds-kit review` on the changed files. The Paper boards were redrawn from the code after the build (no Meter, no total line, no 390 panel).

## Mismatches between the board and the kit (code wins)

- The board strokes the Minus icon with `line.strong`. The build uses `--border-strong`.
- The ghost Button's padding sets "All N features" in a little from the rows above it.
- Eight logos wrap to two rows in a narrow card.

## Decisions (Boris, Dec 6)

1. Props: yes. Final set is `limits`, `notIncluded`, `integrations`, `integrationsTotal`, `featuresVisible`.
2. Keep both limits and features: yes.
3. Fit stays words: yes.
4. New words: kit Badge (or Tag). Badge was built first, then replaced by plain text to match the board (see below).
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
