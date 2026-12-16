import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";
import type { LogoStripLogo } from "../LogoStrip/LogoStrip.types";

export type PricingInterval = "month" | "year";

/** One limit row: icon, label, and a value in one right column (mono), e.g. { label: "Workspaces", value: "5", icon: "LayoutGrid" }. */
export interface PricingLimit {
  /** Default: label. */
  id?: string;
  label: string;
  value: string;
  /** Decorative bare 16 Lucide icon before the label. */
  icon?: KitIcon;
}

/** One app a plan connects to. Same shape as a LogoStrip logo: name is the accessible name; src for an image, logo for a node. */
export type PricingIntegration = Pick<LogoStripLogo, "name" | "src" | "logo">;

/** stacked: one card per plan in a row. wide: one plan per row, features in two columns. */
export type PricingLayout = "stacked" | "wide";

export interface PricingPlan {
  id: string;
  name: string;
  /** e.g. "For growing teams" */
  tagline?: string;
  /** Price per unit per month when billed monthly. */
  price: number;
  /** Price per unit per month when billed yearly. Default: same as price. */
  yearlyPrice?: number;
  features: string[];
  /** Limits as rows with the value in one right column (mono). Shown before the features. */
  limits?: PricingLimit[];
  /** Things this plan does not include: plain rows with a Minus icon in subtle text, right after the included features, in their own list. */
  notIncluded?: string[];
  /** Apps this plan connects to, as logos. */
  integrations?: PricingIntegration[];
  /** Total apps in the catalogue: the mono count text after "Connects" reads "5 of 8". Without it the count reads "5". */
  integrationsTotal?: number;
  /** One line above the features, e.g. "Everything in Starter, plus". Plain text, not a heading. */
  featuresLead?: string;
  /** Decorative bare 16 Lucide icon before the plan name. */
  icon?: KitIcon;
  /** One line on how this plan fits current usage, e.g. "Fits with 13,760 credits spare" or "Too small for 11,240 credits". */
  fit?: string;
  /** Button label. Default "Choose <name>". */
  ctaLabel?: string;
  /** The plan to steer toward: its CTA is the one solid primary. Only the first recommended plan counts. */
  recommended?: boolean;
  /** The plan the workspace is on: CTA reads "Current plan" and is disabled. */
  current?: boolean;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type PricingPlansOwnedKeys = "children" | "title" | "aria-labelledby" | "onSelect";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface PricingPlansProps extends Omit<ComponentPropsWithoutRef<"section">, PricingPlansOwnedKeys> {
  plans: PricingPlan[];
  interval: PricingInterval;
  onIntervalChange: (interval: PricingInterval) => void;
  onSelect: (id: string) => void;
  /** The h3 block title, like "Choose a plan". Leave it out to render no heading, e.g. under a page or block heading of your own. */
  title?: string;
  description?: string;
  /** Next to the interval switch, e.g. "Save 17% with yearly". */
  savingsLabel?: string;
  /** Under the cards, e.g. "Prices exclude tax. Change or cancel any time." */
  footnote?: string;
  /** Default "stacked". wide falls back to stacked when the plans are narrower than --grid-breakpoint-md. */
  layout?: PricingLayout;
  /** The Badge word on the recommended plan, e.g. "Most popular". Default "Recommended". */
  recommendedLabel?: string;
  /** Feature rows shown before the rest fold behind a small ghost Button, "All N features", that reveals them. N counts included and not-included rows. Default: all. */
  featuresVisible?: number;
  /** Default "$". */
  currency?: string;
  /** Default "/ seat / month". */
  unitLabel?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  ref?: Ref<HTMLElement>;
}
