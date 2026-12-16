import contract from "../../packages/kit/contracts/invoiceadjustment.json";
import type { BlockDoc } from "./types";

export const invoiceAdjustmentDoc: BlockDoc = {
  slug: "invoice-adjustment",
  label: "Invoice adjustment",
  name: "InvoiceAdjustment",
  contract,
  lead: "An agent's proposed credit note, marked up on the invoice it changes, with the reason and what issuing it does.",
  details:
    "The issued invoice stays as it is, with the removed line struck through, the added line tinted and the totals before and after. Beside it sit why the agent proposes the change, with numbered evidence to open, and what issuing it changes for the balance, refunds and the tax return. Issue credit note is the one primary; Reject and Edit sit beside it.",
  usage: `import { InvoiceAdjustment } from "agentic-ds-kit";

export function CreditNoteReview({ proposal }) {
  return (
    <main className="layout-content">
      <InvoiceAdjustment
        title={proposal.question}   // "Credit $57.60 on Acme's November invoice?"
        agent="Credit note drafter"
        time={proposal.time}
        invoice={proposal.invoice}  // InvoiceDocument fields; lines with change, *Before totals
        reason={proposal.reason}
        evidence={proposal.evidence} // { id, title, detail? }[]
        effects={proposal.effects}   // { id, label, value, before? }[]
        effectsNote={proposal.voidNote}
        onOpenEvidence={(id) => openEvidence(id)}
        onReject={() => reject(proposal.id)}
        onEdit={() => editDraft(proposal.id)}
        onIssue={() => issueCreditNote(proposal.id)}
      />
    </main>
  );
}`,
};
