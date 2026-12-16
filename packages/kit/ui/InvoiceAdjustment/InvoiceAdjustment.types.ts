import type { ComponentPropsWithoutRef, Ref } from "react";
import type { InvoiceDocumentProps } from "../InvoiceDocument/InvoiceDocument.types";

/**
 * The issued invoice as it stands, marked up with the proposed change: InvoiceDocument fields, with
 * `change` on the lines the agent removes or adds and the earlier totals in `subtotalBefore`,
 * `taxBefore` and `totalBefore`.
 */
export type InvoiceAdjustmentInvoice = Pick<
  InvoiceDocumentProps,
  | "number"
  | "status"
  | "from"
  | "to"
  | "issuedOn"
  | "dueOn"
  | "period"
  | "lines"
  | "subtotal"
  | "subtotalBefore"
  | "taxLabel"
  | "tax"
  | "taxBefore"
  | "total"
  | "totalBefore"
  | "footnote"
>;

/** One piece of evidence behind the proposal, numbered in order. */
export interface InvoiceAdjustmentEvidence {
  id: string;
  /** e.g. "Seat log · 2 seats removed". */
  title: string;
  /** e.g. "Dana Ortiz · 31 Oct 2026, 16:20 · 3 → 1 extra seats". */
  detail?: string;
}

/** One effect of issuing the credit note. With `before`, it reads "before → value". */
export interface InvoiceAdjustmentEffect {
  id: string;
  /** e.g. "Acme's balance". */
  label: string;
  /** Pre-formatted, e.g. "$57.60 credit" or "none". */
  value: string;
  /** Pre-formatted earlier value, e.g. "$0.00". */
  before?: string;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type InvoiceAdjustmentOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface InvoiceAdjustmentProps extends Omit<ComponentPropsWithoutRef<"section">, InvoiceAdjustmentOwnedKeys> {
  /** The decision as a question, e.g. "Credit $57.60 on Acme's November invoice?". */
  title: string;
  /** Warning Badge beside the title. Default "Needs you"; pass "" for none. */
  badge?: string;
  /** Who drafted it, e.g. "Credit note drafter". Starts the line under the title. */
  agent: string;
  /** When it was drafted, e.g. "10:42". Ends the line under the title. */
  time?: string;
  invoice: InvoiceAdjustmentInvoice;
  /** Download on the invoice. */
  onDownload?: () => void;
  /** Why the agent proposes it, in one or two sentences. */
  reason: string;
  evidence?: InvoiceAdjustmentEvidence[];
  /** (evidenceId) => void. Each evidence row's open icon button. */
  onOpenEvidence?: (evidenceId: string) => void;
  /** What issuing the credit note changes: the credit note, the balance, any refund, the tax return. */
  effects: InvoiceAdjustmentEffect[];
  /** One line under the effects, e.g. "Can be voided until the November return is filed on 07 Jan.". */
  effectsNote?: string;
  onReject?: () => void;
  onEdit?: () => void;
  /** The one solid primary. */
  onIssue?: () => void;
  /** Default "Issue credit note". */
  issueLabel?: string;
  ref?: Ref<HTMLElement>;
}
