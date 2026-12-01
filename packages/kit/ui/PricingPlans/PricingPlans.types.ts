import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

export type PricingInterval = "month" | "year";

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
  /** One line above the features, e.g. "Everything in Starter, plus". Plain text, not a heading. */
  featuresLead?: string;
  /** Decorative Lucide icon on a small neutral tile before the plan name. */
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
  /** Default "Choose a plan". */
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
  /** Default "$". */
  currency?: string;
  /** Default "/ seat / month". */
  unitLabel?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  ref?: Ref<HTMLElement>;
}
