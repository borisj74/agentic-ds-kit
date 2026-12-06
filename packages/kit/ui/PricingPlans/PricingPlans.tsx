"use client";

import { useId, useState } from "react";
import { useChartSize } from "../shared/useChartSize";
import { Check, Minus } from "lucide-react";
import { LucideByName } from "../Button/lucideName";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { NumberTransition } from "../NumberTransition";
import { SegmentedControl } from "../SegmentedControl";
import { TileGroup } from "../TileGroup";
import { Collapsible } from "../Collapsible";
import { Skeleton } from "../Skeleton";
import { LoadError } from "../LoadError";
import { cx } from "../shared/cx";
import type { PricingPlan, PricingPlansProps } from "./PricingPlans.types";
import styles from "./PricingPlans.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { PricingPlansProps, PricingPlan, PricingInterval, PricingLayout, PricingLimit, PricingIntegration } from "./PricingPlans.types";

/** Width in rem below which the plans become a TileGroup. */
const COMPACT_REM = 30;

const rootFontSize = () =>
  typeof window === "undefined" ? 16 : Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;

/** --grid-breakpoint-md in px, read at runtime so the wide layout follows the token (64rem fallback). */
const breakpointMdPx = () => {
  if (typeof window === "undefined") return 64 * 16;
  const value = window.getComputedStyle(document.documentElement).getPropertyValue("--grid-breakpoint-md").trim();
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) return 64 * rootFontSize();
  return value.endsWith("px") ? amount : amount * rootFontSize();
};

/**
 * An in-product plan comparison for upgrades, not a marketing page: a Monthly / Yearly switch, one card per
 * plan with price, limits, features and one CTA. Recommended and current are words. Built on kit SegmentedControl,
 * Badge, Button and NumberTransition. Stacked (one card per plan) or wide (one plan per row, features in two
 * columns). Limits, not-included rows and connected apps are optional; long feature lists fold into a kit
 * Collapsible. Below 30rem the cards become a kit TileGroup with one button.
 */
export function PricingPlans({
  plans,
  interval,
  onIntervalChange,
  onSelect,
  title = "Choose a plan",
  description,
  savingsLabel,
  footnote,
  featuresVisible,
  currency = "$",
  unitLabel = "/ seat / month",
  layout = "stacked",
  recommendedLabel = "Recommended",
  loading = false,
  error,
  onRetry,
  className,
  ref,
  ...rest
}: PricingPlansProps) {
  const titleId = useId();
  const yearly = interval === "year";
  // Below 30rem of width the cards become one TileGroup and one button. Only one of the two is rendered,
  // so there is never more than one solid primary; before measuring (SSR) the cards show.
  const { ref: measureRef, width } = useChartSize(0);
  const compact = width > 0 && width < COMPACT_REM * rootFontSize();
  // Wide needs room for the plan column and two feature columns; narrower, it falls back to stacked.
  // Before measuring (SSR) the asked-for layout shows.
  const wide = layout === "wide" && !compact && (width === 0 || width >= breakpointMdPx());
  // Only one plan is highlighted: the first recommended plan that is not the current one.
  const recommendedPlans = plans.filter((plan) => plan.recommended && !plan.current);
  const recommendedId = recommendedPlans[0]?.id;
  if (process.env.NODE_ENV !== "production" && recommendedPlans.length > 1) {
    console.warn(
      `PricingPlans: ${recommendedPlans.length} plans are recommended; only "${recommendedPlans[0].name}" is highlighted. Mark one plan recommended.`,
    );
  }
  const spokenUnit = unitLabel.replace(/\//g, "per").trim();
  const choosable = plans.filter((plan) => !plan.current);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const pickedPlan =
    plans.find((plan) => plan.id === picked && !plan.current) ?? choosable.find((plan) => plan.id === recommendedId) ?? choosable[0];
  const priceOf = (plan: PricingPlan) => (yearly && plan.yearlyPrice !== undefined ? plan.yearlyPrice : plan.price);
  // Savings are said once, by savingsLabel next to the switch; each card only says how it is billed.
  const billed = yearly ? "Billed yearly" : "Billed monthly";
  const spokenBilled = billed.toLowerCase();

  return (
    <section
      {...rest}
      {...nisthaAttr("pricingplans", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <h3 id={titleId} className={styles.title}>
            {title}
          </h3>
          {description ? <p className={styles.description}>{description}</p> : null}
        </div>
        {!error ? (
          <div className={styles.interval}>
            <SegmentedControl
              size="sm"
              ariaLabel="Billing interval"
              value={interval}
              onChange={(value) => onIntervalChange(value === "year" ? "year" : "month")}
              disabled={loading}
              items={[
                { value: "month", label: "Monthly" },
                { value: "year", label: "Yearly" },
              ]}
            />
            {savingsLabel ? <span className={styles.savings}>{savingsLabel}</span> : null}
          </div>
        ) : null}
      </header>

      {loading ? (
        <div className={styles.grid}>
          {[0, 1, 2].map((card) => (
            <Skeleton key={card} shape="rect" width="100%" height="calc(var(--space-16) * 4)" />
          ))}
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : (
        <div ref={measureRef} className={styles.body}>
          {compact ? null : (
            <ul className={cx(styles.grid, wide && styles.gridWide)} aria-label="Plans">
              {plans.map((plan) => {
                const price = priceOf(plan);
                // Only the recommended plan is highlighted; the current plan is said by its neutral Badge.
                const highlight = plan.id === recommendedId;
                const nameId = `${titleId}-${plan.id}`;
                const leadId = `${nameId}-lead`;
                const shown = featuresVisible !== undefined ? Math.max(0, featuresVisible) : plan.features.length;
                const visibleFeatures = plan.features.slice(0, shown);
                const foldedFeatures = plan.features.slice(shown);
                const featureItems = (features: string[]) =>
                  features.map((feature) => (
                    <li key={feature} className={styles.feature}>
                      <Check size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={styles.check} />
                      {feature}
                    </li>
                  ));
                const integrations = plan.integrations ?? [];
                const connectsCount =
                  plan.integrationsTotal !== undefined ? `${integrations.length} of ${plan.integrationsTotal}` : `${integrations.length}`;
                return (
                  <li key={plan.id} className={cx(styles.plan, wide && "layout-split--secondary", wide && styles.planWide, highlight && styles.planHighlight)}>
                    <div className={styles.planMain}>
                      <div className={styles.planHead}>
                        <div className={styles.planTitle}>
                          {plan.icon ? (
                            <span className={styles.icon} aria-hidden="true">
                              <LucideByName name={plan.icon} size={16} className={styles.glyph} />
                            </span>
                          ) : null}
                          <h4 id={nameId} className={styles.planName}>
                            {plan.name}
                          </h4>
                        </div>
                        {plan.current ? (
                          <Badge tone="neutral" size="sm">
                            Current plan
                          </Badge>
                        ) : highlight ? (
                          <Badge tone="info" size="sm">
                            {recommendedLabel}
                          </Badge>
                        ) : null}
                      </div>
                      {plan.tagline ? <p className={styles.tagline}>{plan.tagline}</p> : null}
                      {plan.fit ? <p className={styles.fit}>{plan.fit}</p> : null}
                      <p className={styles.price}>
                        <NumberTransition
                          className={styles.amount}
                          size="lg"
                          value={price}
                          format={(value) => `${currency}${value}`}
                          label={`${plan.name}: ${currency}${price} ${spokenUnit}, ${spokenBilled}`}
                        />
                        <span className={styles.unit} aria-hidden="true">
                          {unitLabel}
                        </span>
                      </p>
                      <p className={styles.billed} aria-hidden="true">
                        {billed}
                      </p>
                      <Button
                        block
                        size="md"
                        appearance={highlight ? "solid" : "outline"}
                        mode={highlight ? "primary" : "neutral"}
                        disabled={plan.current}
                        aria-describedby={nameId}
                        onClick={() => onSelect(plan.id)}
                      >
                        {plan.current ? "Current plan" : (plan.ctaLabel ?? `Choose ${plan.name}`)}
                      </Button>
                    </div>
                    <div className={styles.planFeatures}>
                      {plan.limits?.length ? (
                        <dl className={cx(styles.limits, wide && "layout-split")} aria-label={`${plan.name} limits`}>
                          {plan.limits.map((limit) => (
                            <div key={limit.id ?? limit.label} className={styles.limit}>
                              <dt className={styles.limitLabel}>
                                {limit.icon ? (
                                  <span className={styles.icon} aria-hidden="true">
                                    <LucideByName name={limit.icon} size={16} className={styles.glyph} />
                                  </span>
                                ) : null}
                                {limit.label}
                              </dt>
                              <dd className={styles.limitValue}>{limit.value}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                      {plan.featuresLead ? (
                        <p id={leadId} className={styles.featuresLead}>
                          {plan.featuresLead}
                        </p>
                      ) : null}
                      {visibleFeatures.length ? (
                        <ul
                          className={cx(styles.features, wide && "layout-split")}
                          aria-label={`${plan.name} includes`}
                          aria-describedby={plan.featuresLead ? leadId : undefined}
                        >
                          {featureItems(visibleFeatures)}
                        </ul>
                      ) : null}
                      {foldedFeatures.length ? (
                        <Collapsible trigger={`All ${plan.features.length} features`} className={styles.more}>
                          <ul
                            className={cx(styles.features, wide && "layout-split")}
                            aria-label={visibleFeatures.length ? `${plan.name} also includes` : `${plan.name} includes`}
                          >
                            {featureItems(foldedFeatures)}
                          </ul>
                        </Collapsible>
                      ) : null}
                      {plan.notIncluded?.length ? (
                        <div className={styles.group}>
                          {/* The list name says it; the Badge is its visible heading. */}
                          <span className={styles.groupHead} aria-hidden="true">
                            <Badge tone="neutral" size="sm">
                              Not included
                            </Badge>
                          </span>
                          <ul
                            className={cx(styles.features, wide && "layout-split")}
                            aria-label={`${plan.name} does not include`}
                          >
                            {plan.notIncluded.map((item) => (
                              <li key={item} className={cx(styles.feature, styles.excluded)}>
                                <Minus size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={styles.check} />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {integrations.length ? (
                        <div className={styles.group}>
                          <p className={styles.groupHead} aria-hidden="true">
                            <span className={styles.featuresLead}>Connects</span>
                            <Badge tone="neutral" size="sm">
                              {connectsCount}
                            </Badge>
                          </p>
                          <ul className={styles.logos} aria-label={`${plan.name} connects, ${connectsCount}`}>
                            {integrations.map((app) => (
                              <li key={app.name} className={styles.logo}>
                                {app.logo ? (
                                  <span className={styles.logoMark} role="img" aria-label={app.name}>
                                    {app.logo}
                                  </span>
                                ) : app.src ? (
                                  <img className={styles.logoMark} src={app.src} alt={app.name} loading="lazy" decoding="async" />
                                ) : (
                                  <span className={styles.logoName}>{app.name}</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {compact ? (
            <div className={styles.compact}>
              <TileGroup
                ariaLabel="Plans"
                value={pickedPlan?.id}
                onChange={setPicked}
                items={plans.map((plan) => ({
                  value: plan.id,
                  title: plan.id === recommendedId ? `${plan.name} · ${recommendedLabel}` : plan.name,
                  description: [plan.current ? "Current plan" : null, plan.fit ?? plan.tagline].filter(Boolean).join(" · ") || undefined,
                  meta: `${currency}${priceOf(plan)}`,
                  disabled: plan.current,
                }))}
              />
              {pickedPlan ? (
                <Button block size="lg" onClick={() => onSelect(pickedPlan.id)}>
                  {pickedPlan.ctaLabel ?? `Choose ${pickedPlan.name}`}
                </Button>
              ) : null}
            </div>
          ) : null}
          {footnote ? <p className={styles.footnote}>{footnote}</p> : null}
        </div>
      )}
    </section>
  );
}
