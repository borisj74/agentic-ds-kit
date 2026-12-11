import type { ComponentPropsWithoutRef, Ref } from "react";
import type { UsageListItem } from "../UsageList/UsageList.types";
import type { UsageMeterProps } from "../UsageMeter/UsageMeter.types";
import type { InvoiceDocumentProps, InvoiceLine } from "../InvoiceDocument/InvoiceDocument.types";

/** The plan the account is on. Prices are pre-formatted: currency stays with the caller. */
export interface UsageBillingPlan {
  /** e.g. "Pro". */
  name: string;
  /** e.g. "$49". */
  price: string;
  /** e.g. "per month · 5 seats". */
  priceNote?: string;
  /** e.g. "$49.00 on 1 Dec". */
  nextCharge?: string;
  /** e.g. "Visa ending 4242". */
  paymentMethod?: string;
  /** The plan Upgrade moves to, e.g. "Team": the button reads "Upgrade to Team". */
  upgradeTo?: string;
  /** Whether the upgrade plan covers this period, e.g. "Scale covers this month with 13,760 credits spare, for $360.00 more a month". */
  fit?: string;
}

/**
 * The main allowance: a Card with the used figure, a kit Meter, the categories in one line and the
 * daily bars (kit BarChart, dailyCap as a dashed pace line). Upgrade lives on the plan strip.
 */
export type UsageBillingAllowance = Pick<
  UsageMeterProps,
  "used" | "limit" | "unit" | "categories" | "periodStart" | "resetLabel" | "daily" | "dailyLabels" | "dailyCap" | "warnAt" | "paceNote" | "overage"
> & {
  /** Card title. Default "AI credits". */
  title?: string;
};

/** Breakdown bar tone: the plan in brand, overage in danger, anything else neutral. */
export type UsageBillingLineTone = "brand" | "danger" | "neutral";

/** An InvoiceDocument line, plus what its breakdown bar needs. */
export interface UsageBillingUpcomingLine extends InvoiceLine {
  /** The amount as a number, sizing the line's bar against the largest one. Without it the row has no bar. */
  value?: number;
  /** Bar tone. Default neutral. */
  tone?: UsageBillingLineTone;
}

/**
 * The next invoice as an estimate: the total, a breakdown with a bar per line and the forecast.
 * The fields are InvoiceDocument's, so the same data opens the full invoice.
 */
export type UsageBillingUpcoming = Pick<
  InvoiceDocumentProps,
  "number" | "to" | "from" | "issuedOn" | "period" | "subtotal" | "taxLabel" | "tax" | "total" | "footnote"
> & {
  lines: UsageBillingUpcomingLine[];
  /** The tax as a number, so the tax row draws its neutral bar against the largest line. Without it, no tax bar. */
  taxValue?: number;
  /** Where the total is heading, e.g. "16,000 by 30 Nov · $240 overage · $1,130 total". Reads "At this pace, about: …". */
  forecast?: string;
};

/** The same words as InvoiceDocument. `open` is kept as an alias of `issued` and also reads Issued. */
export type UsageBillingInvoiceStatus = "paid" | "issued" | "open" | "overdue" | "void";

/** A recent invoice: one kit Table row with a Download action. */
export interface UsageBillingInvoice {
  id: string;
  /** e.g. "INV-2026-0117". */
  number: string;
  /** e.g. "1 Nov 2026". */
  date: string;
  /** Pre-formatted, e.g. "$49.00". */
  amount: string;
  status: UsageBillingInvoiceStatus;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type UsageBillingOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface UsageBillingProps extends Omit<ComponentPropsWithoutRef<"section">, UsageBillingOwnedKeys> {
  plan: UsageBillingPlan;
  allowance: UsageBillingAllowance;
  /** The next invoice as an estimate, first, beside the main allowance. */
  upcoming?: UsageBillingUpcoming;
  /** The plan's other limits (seats, projects, storage …), as kit UsageList rows. */
  limits?: UsageListItem[];
  /** Newest first. The block shows up to `invoiceLimit`. */
  invoices?: UsageBillingInvoice[];
  /** How many invoices to list. Default 4. */
  invoiceLimit?: number;
  /** The one solid primary: Upgrade on the plan strip. Without it the button is not shown. */
  onUpgrade?: () => void;
  onManagePayment?: () => void;
  onDownloadInvoice?: (invoiceId: string) => void;
  /** All invoices: "All {n} invoices" in the invoices card header. */
  onViewInvoices?: () => void;
  /** View usage, a ghost button in the AI credits card header. */
  onViewUsage?: () => void;
  /** Block heading. Default "Usage & billing". */
  title?: string;
  /** Line under the heading. Default "Your plan, what you have used this period and what it costs." */
  description?: string;
  ref?: Ref<HTMLElement>;
}
