"use client";

import { useId, useMemo } from "react";
import { CircleCheck, TrendingUp } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { BarChart } from "../BarChart";
import { Button } from "../Button";
import { Card } from "../Card";
import { Divider } from "../Divider";
import { Meter } from "../Meter";
import { Progress } from "../Progress";
import { Table } from "../Table";
import type { TableRow } from "../Table/Table.types";
import { UsageList } from "../UsageList";
import { USAGE_WARN_AT } from "../UsageMeter/UsageMeter";
import { cx } from "../shared/cx";
import {
  ALLOWANCE_TITLE,
  INVOICE_COLUMNS,
  INVOICE_STATUS,
  allowanceBadge,
  allowanceIntent,
  breakdownRows,
  categoryLine,
  dailyNote,
  limitsSummary,
  nextInvoiceLine,
  num,
  shownInvoices,
  upgradeIsPrimary,
  upgradeLabel,
} from "./usageBilling.logic";
import type { UsageBillingProps } from "./UsageBilling.types";
import styles from "./UsageBilling.module.css";
import { nisthaAttr } from "../shared/inspect";

export type {
  UsageBillingProps,
  UsageBillingPlan,
  UsageBillingAllowance,
  UsageBillingUpcoming,
  UsageBillingUpcomingLine,
  UsageBillingLineTone,
  UsageBillingInvoice,
  UsageBillingInvoiceStatus,
} from "./UsageBilling.types";

/**
 * Block: what the account will pay and why. The next invoice estimate first, beside the main
 * allowance; then the other limits beside the invoices (kit Table, Download per row); then the plan
 * as a slim strip with Manage payment and Upgrade, the one solid primary.
 */
export function UsageBilling(props: UsageBillingProps) {
  const {
    plan,
    allowance,
    upcoming,
    limits = [],
    invoices = [],
    invoiceLimit = 4,
    onUpgrade,
    onManagePayment,
    onDownloadInvoice,
    onViewInvoices,
    onViewUsage,
    title = "Usage & billing",
    description = "Your plan, what you have used this period and what it costs.",
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const warnAt = allowance.warnAt ?? USAGE_WARN_AT;
  const shown = useMemo(() => shownInvoices(invoices, invoiceLimit), [invoices, invoiceLimit]);

  // Next invoice: the estimate total, its breakdown with a bar per line, and where it is heading.
  const nextInvoiceCard = upcoming ? (
    <Card
      title="Next invoice"
      badgeInline
      badge={
        <Badge tone="neutral" size="sm">
          Estimate
        </Badge>
      }
    >
      <div className={styles.body}>
        <div className={styles.figureBlock}>
          <p className={styles.figure}>
            <span className={styles.srOnly}>Estimated total </span>
            {upcoming.total}
          </p>
          <p className={styles.lead}>{nextInvoiceLine(upcoming)}</p>
        </div>
        <dl className={styles.breakdown}>
          {breakdownRows(upcoming).map((row) => (
            <div key={row.id} className={styles.breakdownRow}>
              <dt className={styles.breakdownLabel}>{row.label}</dt>
              <dd className={styles.breakdownBar}>
                {row.percent !== undefined ? (
                  <Progress value={row.percent} size="md" tone={row.tone} ariaLabel={`${row.label}, ${row.amount}`} />
                ) : null}
              </dd>
              <dd className={cx(styles.amount, row.tone === "danger" && styles.amountDanger)}>{row.amount}</dd>
            </div>
          ))}
        </dl>
        {upcoming.forecast ? (
          <p className={styles.forecast}>
            <TrendingUp size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={styles.forecastIcon} />
            At this pace, about: {upcoming.forecast}
          </p>
        ) : null}
      </div>
    </Card>
  ) : null;

  // AI credits: the used figure, a Meter, the categories in one line and the daily bars with the pace.
  const over = Math.max(0, allowance.used - allowance.limit);
  const badge = allowanceBadge(allowance.used, allowance.limit, warnAt);
  const unit = allowance.unit ?? "";
  const allowanceTitle = allowance.title || ALLOWANCE_TITLE;
  const meterLabel = over
    ? `${allowanceTitle}: ${num(allowance.used)} of ${num(allowance.limit)} ${unit}, ${num(over)} over the limit${allowance.overage ? `, ${allowance.overage.amount} overage so far` : ""}`
    : `${allowanceTitle}: ${num(allowance.used)} of ${num(allowance.limit)} ${unit}`;
  const daily = allowance.daily ?? [];
  const dailyLabels = allowance.dailyLabels ?? daily.map((_, index) => String(index + 1));
  const categories = allowance.categories ?? [];
  const allowanceCard = (
    <Card
      title={allowanceTitle}
      badgeInline
      badge={
        <Badge tone={badge.tone} size="sm">
          {badge.label}
        </Badge>
      }
      headerAction={onViewUsage ? { label: "View usage", appearance: "ghost", mode: "neutral", onClick: onViewUsage } : undefined}
    >
      <>
        <div className={styles.meterBlock}>
          <p className={styles.figureRow}>
            <span className={styles.figure}>{num(allowance.used)}</span>
            <span className={styles.lead}>
              {[`of ${num(allowance.limit)}${unit ? ` ${unit}` : ""}`, allowance.resetLabel, allowance.paceNote].filter(Boolean).join(" · ")}
            </span>
          </p>
          <Meter value={allowance.limit > 0 ? Math.min(100, (allowance.used / allowance.limit) * 100) : 0} intent={allowanceIntent(allowance.used, allowance.limit, warnAt)} size="md" label={meterLabel} />
          {categories.length ? <p className={styles.caption}>{categoryLine(categories)}</p> : null}
        </div>
        {daily.length ? <Divider /> : null}
        {daily.length ? (
          <BarChart
            title="Daily usage"
            description={dailyNote(daily, allowance.dailyCap)}
            height={96}
            showGrid={false}
            showTable={false}
            tickInterval={Math.max(1, dailyLabels.length - 1)}
            data={daily.map((value, index) => ({ label: dailyLabels[index], value }))}
            referenceLine={allowance.dailyCap ? { value: allowance.dailyCap, label: "pace", overTone: "warning" } : undefined}
          />
        ) : null}
      </>
    </Card>
  );

  const limitsCard = limits.length ? (
    <Card title="Other limits" description={limitsSummary(limits)}>
      <UsageList label="Other limits" items={limits} />
    </Card>
  ) : null;

  const invoiceRows: TableRow[] = shown.map((invoice) => ({
    id: invoice.id,
    number: invoice.number,
    date: invoice.date,
    amount: invoice.amount,
    status: (
      <Badge tone={INVOICE_STATUS[invoice.status].tone} size="sm">
        {INVOICE_STATUS[invoice.status].label}
      </Badge>
    ),
  }));
  const invoicesCard = invoices.length ? (
    <Card
      title="Invoices"
      headerAction={
        onViewInvoices
          ? { label: `All ${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"}`, appearance: "ghost", mode: "neutral", onClick: onViewInvoices }
          : undefined
      }
    >
      <Table
        className={styles.invoices}
        aria-label={`Recent invoices, ${shown.length} of ${invoices.length}`}
        columns={INVOICE_COLUMNS}
        rows={invoiceRows}
        stack
        rowActionsAs="icons"
        rowActions={(_, index) => {
          const invoice = shown[index];
          return invoice
            ? [{ icon: "Download", ariaLabel: `Download ${invoice.number}`, onClick: () => onDownloadInvoice?.(invoice.id) }]
            : [];
        }}
      />
    </Card>
  ) : null;

  // Plan strip: Upgrade is solid only at or past warnAt. Manage payment comes first on a wide strip;
  // on a narrow one the buttons stack full width with Upgrade on top.
  const upgradePrimary = upgradeIsPrimary(allowance.used, allowance.limit, warnAt);
  const planStrip = (
    <Card className={styles.planCard} aria-label={`${plan.name} plan`}>
      <div className={styles.strip}>
        <dl className={styles.planFacts}>
          <div className={styles.planName}>
            <dt className={styles.planTitle}>{plan.name} plan</dt>
            <dd className={styles.lead}>
              <span className={styles.price}>{plan.price}</span>
              {plan.priceNote ? ` ${plan.priceNote}` : ""}
            </dd>
          </div>
          {plan.nextCharge && !upcoming ? (
            <div className={styles.planFact}>
              <dt className={styles.caption}>Next charge</dt>
              <dd className={styles.value}>{plan.nextCharge}</dd>
            </div>
          ) : null}
          {plan.paymentMethod ? (
            <div className={styles.planFact}>
              <dt className={styles.caption}>Payment method</dt>
              <dd className={styles.value}>{plan.paymentMethod}</dd>
            </div>
          ) : null}
          {plan.fit ? (
            <div className={cx(styles.planFact, styles.fit)}>
              <dt className={styles.srOnly}>{plan.upgradeTo ? `${plan.upgradeTo} plan` : "Upgrade"}</dt>
              <dd className={styles.fitText}>
                <CircleCheck size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={styles.fitIcon} />
                {plan.fit}
              </dd>
            </div>
          ) : null}
        </dl>
        {onManagePayment || onUpgrade ? (
          <div className={styles.planActions}>
            {onManagePayment ? (
              <Button className={styles.manage} appearance="outline" mode="neutral" onClick={onManagePayment}>
                Manage payment
              </Button>
            ) : null}
            {onUpgrade ? (
              <Button
                className={styles.upgrade}
                appearance={upgradePrimary ? "solid" : "outline"}
                mode={upgradePrimary ? "primary" : "neutral"}
                onClick={onUpgrade}
              >
                {upgradeLabel(plan.upgradeTo)}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );

  return (
    <section {...rest} {...nisthaAttr("usagebilling", rest)} ref={ref} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <header className={styles.heading}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {description ? <p className={styles.description}>{description}</p> : null}
      </header>

      {nextInvoiceCard ? (
        <>
          <div className={cx("layout-split", styles.split)}>
            {nextInvoiceCard}
            {allowanceCard}
          </div>
          {limitsCard || invoicesCard ? (
            <div className={cx(limitsCard && invoicesCard ? "layout-split" : undefined, styles.split)}>
              {limitsCard}
              {invoicesCard}
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className={cx(limitsCard ? "layout-split" : undefined, styles.split)}>
            {allowanceCard}
            {limitsCard}
          </div>
          {invoicesCard}
        </>
      )}

      {planStrip}
    </section>
  );
}
