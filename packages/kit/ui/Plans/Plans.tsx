"use client";

import { useEffect, useId, useState } from "react";
import { Accordion } from "../Accordion";
import { PricingPlans } from "../PricingPlans";
import { cx } from "../shared/cx";
import { faqItems, plansHandlers } from "./plans.logic";
import type { PlansInterval, PlansProps } from "./Plans.types";
import styles from "./Plans.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { PlansProps, PlansPlan, PlansInterval, PlansFaq } from "./Plans.types";

/** The deprecation warning prints once per page load, not once per mount. */
let warnedDeprecated = false;

/**
 * @deprecated Use PricingPlans, with your own heading and a kit Accordion for questions. Plans
 * will be removed in the next minor release.
 *
 * Block: a pricing section. Heading and lead, PricingPlans with its Monthly / Yearly switch and
 * an FAQ Accordion. The recommended plan's CTA is the one solid primary.
 */
export function Plans(props: PlansProps) {
  const {
    plans,
    interval: intervalProp,
    defaultInterval = "month",
    onIntervalChange,
    onChoosePlan,
    faqs,
    title = "Pricing",
    description,
    // Deprecated: taken out so it never reaches the DOM, but not rendered. Plans has one block title, its h2.
    plansTitle,
    faqTitle = "Questions",
    savingsLabel,
    footnote,
    currency,
    unitLabel,
    layout,
    recommendedLabel,
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const faqId = useId();
  const [innerInterval, setInnerInterval] = useState<PlansInterval>(defaultInterval);
  const interval = intervalProp ?? innerInterval;

  const handlers = plansHandlers({
    interval,
    setInterval: intervalProp === undefined ? setInnerInterval : undefined,
    onIntervalChange,
    onChoosePlan,
  });

  const questions = faqItems(faqs);

  useEffect(() => {
    if (!warnedDeprecated && process.env.NODE_ENV !== "production") {
      warnedDeprecated = true;
      console.warn(
        "[agentic-ds-kit] Plans is deprecated and will be removed in the next minor release. Use PricingPlans, with your own heading and an Accordion for questions.",
      );
    }
  }, []);

  useEffect(() => {
    if (plansTitle !== undefined && process.env.NODE_ENV !== "production") {
      console.warn("[agentic-ds-kit] Plans plansTitle is deprecated and not rendered: Plans shows one block title, its h2 (title).");
    }
  }, [plansTitle]);

  return (
    <section {...rest} {...nisthaAttr("plans", rest)} ref={ref} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <header className={styles.heading}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {description ? <p className={styles.lead}>{description}</p> : null}
      </header>

      <PricingPlans
        plans={plans}
        interval={interval}
        onIntervalChange={handlers.changeInterval}
        onSelect={handlers.choose}
        savingsLabel={savingsLabel}
        footnote={footnote}
        currency={currency}
        unitLabel={unitLabel}
        layout={layout}
        recommendedLabel={recommendedLabel}
      />

      {questions.length ? (
        <section className={styles.part} aria-labelledby={faqId}>
          <h3 id={faqId} className={styles.subtitle}>
            {faqTitle}
          </h3>
          <Accordion items={questions} />
        </section>
      ) : null}
    </section>
  );
}
