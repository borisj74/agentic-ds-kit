import type { BadgeTone } from "../Badge/Badge.types";
import type { TableColumn } from "../Table/Table.types";
import type { UsageListItem } from "../UsageList/UsageList.types";
import type { UsageBillingInvoice, UsageBillingInvoiceStatus, UsageBillingLineTone, UsageBillingUpcoming } from "./UsageBilling.types";

/** Same share UsageList warns at. */
export const NEAR_LIMIT = 0.8;

export const num = (value: number) => value.toLocaleString("en-US");

export const INVOICE_STATUS: Record<UsageBillingInvoiceStatus, { label: string; tone: BadgeTone }> = {
  paid: { label: "Paid", tone: "success" },
  issued: { label: "Issued", tone: "info" },
  open: { label: "Issued", tone: "info" },
  overdue: { label: "Overdue", tone: "danger" },
  void: { label: "Void", tone: "neutral" },
};

/** Limits at or past `NEAR_LIMIT` of their allowance. */
export function nearLimitCount(limits: UsageListItem[]): number {
  return limits.filter((item) => item.limit > 0 ? item.used / item.limit >= NEAR_LIMIT : item.used > 0).length;
}

/** The limits card's line: how many limits, and how many are close. */
export function limitsSummary(limits: UsageListItem[]): string {
  const near = nearLimitCount(limits);
  const total = `${limits.length} ${limits.length === 1 ? "limit" : "limits"}`;
  return near ? `${total} · ${near} near ${near === 1 ? "its" : "their"} limit` : `${total} · all within plan`;
}

/** The AI credits badge: how far over, near the limit, or the share used. */
export function allowanceBadge(used: number, limit: number, warnAt: number): { label: string; tone: BadgeTone } {
  const share = limit > 0 ? used / limit : used > 0 ? 1 : 0;
  const over = Math.max(0, used - limit);
  if (over > 0) return { label: `${num(over)} over`, tone: "danger" };
  if (share >= 1) return { label: "Limit reached", tone: "danger" };
  if (share >= warnAt) return { label: "Near limit", tone: "warning" };
  return { label: `${Math.round(share * 100)}% used`, tone: "neutral" };
}

/** The meter's colour: danger at or past the limit, warning from warnAt, brand below. */
export function allowanceIntent(used: number, limit: number, warnAt: number): "danger" | "warning" | undefined {
  const share = limit > 0 ? used / limit : used > 0 ? 1 : 0;
  return share >= 1 ? "danger" : share >= warnAt ? "warning" : undefined;
}

/** Categories in one line, e.g. "Chat 6,120 · Agents 3,880 · Search 1,240". */
export function categoryLine(categories: { label: string; value: number }[]): string {
  return categories.map((category) => `${category.label} ${num(category.value)}`).join(" · ");
}

/** The daily chart's note, e.g. "pace 333 a day · 16 of 21 days over". Without a pace, today's figure. */
export function dailyNote(daily: number[], pace: number | undefined): string | undefined {
  if (!daily.length) return undefined;
  if (!pace) return `today ${num(daily[daily.length - 1])}`;
  const over = daily.filter((value) => value > pace).length;
  return `pace ${num(pace)} a day · ${over} of ${daily.length} ${daily.length === 1 ? "day" : "days"} over`;
}

/** The line under the next invoice total, e.g. "On 1 Dec · INV-1886 · changes with usage until 30 Nov". */
export function nextInvoiceLine(upcoming: Pick<UsageBillingUpcoming, "issuedOn" | "number" | "footnote">): string {
  return [upcoming.issuedOn ? `On ${upcoming.issuedOn}` : "", upcoming.number, upcoming.footnote ?? ""].filter(Boolean).join(" · ");
}

export interface BreakdownRow {
  id: string;
  label: string;
  amount: string;
  /** Bar length, 0 to 100 against the largest line; undefined draws no bar. */
  percent?: number;
  tone: UsageBillingLineTone;
}

/** The next invoice breakdown: each line, then tax, with a bar sized against the largest `value` (or `taxValue`). */
export function breakdownRows(upcoming: Pick<UsageBillingUpcoming, "lines" | "taxLabel" | "tax" | "taxValue">): BreakdownRow[] {
  const isAmount = (value: number | undefined): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;
  const values = [...upcoming.lines.map((line) => line.value), upcoming.tax ? upcoming.taxValue : undefined].filter(isAmount);
  const max = values.length ? Math.max(...values) : 0;
  const share = (value: number | undefined) =>
    max > 0 && typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, (value / max) * 100)) : undefined;
  const rows: BreakdownRow[] = upcoming.lines.map((line) => ({
    id: line.id,
    label: line.description,
    amount: line.amount,
    percent: share(line.value),
    tone: line.tone ?? "neutral",
  }));
  if (upcoming.tax) rows.push({ id: "tax", label: upcoming.taxLabel ?? "Tax", amount: upcoming.tax, percent: share(upcoming.taxValue), tone: "neutral" });
  return rows;
}

/** The allowance card title when the caller gives none. */
export const ALLOWANCE_TITLE = "AI credits";

export const INVOICE_COLUMNS: TableColumn[] = [
  { key: "number", header: "Invoice", emphasis: true },
  { key: "date", header: "Date", compact: true },
  { key: "amount", header: "Amount", numeric: true },
  { key: "status", header: "Status", compact: true },
];

/** The invoices shown: newest first, up to `limit`. */
export function shownInvoices(invoices: UsageBillingInvoice[], limit: number): UsageBillingInvoice[] {
  return invoices.slice(0, Math.max(0, limit));
}

/** Upgrade is solid only once the main allowance reaches its warning share; below that it is outline. */
export function upgradeIsPrimary(used: number, limit: number, warnAt: number): boolean {
  return limit > 0 ? used / limit >= warnAt : used > 0;
}

/** The plan strip's Upgrade label. */
export function upgradeLabel(upgradeTo: string | undefined): string {
  return upgradeTo ? `Upgrade to ${upgradeTo}` : "Upgrade plan";
}
