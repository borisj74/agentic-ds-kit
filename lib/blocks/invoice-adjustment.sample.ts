import type { InvoiceAdjustmentEffect, InvoiceAdjustmentEvidence, InvoiceAdjustmentInvoice } from "agentic-ds-kit";

/**
 * Sample proposal for the InvoiceAdjustment docs: Acme removed two of three extra seats before the
 * November run but was billed for three, so the credit note drafter marks up INV-2026-0117.
 */
export const ADJUSTMENT_INVOICE: InvoiceAdjustmentInvoice = {
  number: "INV-2026-0117",
  status: "paid",
  from: "Northwind Ledger Ltd · example issuer",
  to: "Acme Co · 12 Example St",
  issuedOn: "01 Nov 2026",
  period: "1–30 Nov 2026",
  lines: [
    { id: "plan", description: "Pro plan · Nov 2026", quantity: 1, unitPrice: "$480.00", amount: "$480.00" },
    { id: "seats", description: "Extra seats", quantity: 3, unitPrice: "$24.00", amount: "$72.00", change: "removed" },
    { id: "seats-new", description: "Extra seats · from 31 Oct", quantity: 1, unitPrice: "$24.00", amount: "$24.00", change: "added" },
    { id: "credits", description: "AI credits top-up", quantity: 2, unitPrice: "$50.00", amount: "$100.00" },
  ],
  subtotalBefore: "$652.00",
  subtotal: "$604.00",
  taxLabel: "Tax 20%",
  taxBefore: "$130.40",
  tax: "$120.80",
  totalBefore: "$782.40",
  total: "$724.80",
  footnote: "Paid 03 Nov · the $57.60 difference becomes CN-2026-0042",
};

export const ADJUSTMENT_REASON =
  "Acme removed 2 of 3 extra seats on 31 Oct, before the 1 Nov run, and was still billed for 3. Policy credits removals before the period in full.";

export const ADJUSTMENT_EVIDENCE: InvoiceAdjustmentEvidence[] = [
  { id: "seat-log", title: "Seat log · 2 seats removed", detail: "Dana Ortiz · 31 Oct 2026, 16:20 · 3 → 1 extra seats" },
  { id: "ticket", title: "Ticket #4471 · Acme billing", detail: "“We dropped to 1 extra seat but were charged for 3.” · 05 Nov" },
  { id: "policy", title: "Billing policy 4.2", detail: "Seats removed before the period starts are credited in full" },
];

export const ADJUSTMENT_EFFECTS: InvoiceAdjustmentEffect[] = [
  { id: "credit-note", label: "Credit note CN-2026-0042", value: "$57.60" },
  { id: "balance", label: "Acme's balance", before: "$0.00", value: "$57.60 credit" },
  { id: "refund", label: "Refund to card", value: "none" },
  { id: "vat", label: "VAT due · Nov return", before: "$130.40", value: "$120.80" },
];

export const ADJUSTMENT_NOTE = "Can be voided until the November return is filed on 07 Jan.";
