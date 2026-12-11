import contract from "../../packages/kit/contracts/usagebilling.json";
import type { BlockDoc } from "./types";

export const usageBillingDoc: BlockDoc = {
  slug: "usage-billing",
  label: "Usage & billing",
  name: "UsageBilling",
  contract,
  lead: "What the next invoice will be and why: the estimate first, then usage, limits, past invoices and the plan.",
  details:
    "The next invoice estimate sits beside the AI credits it depends on, with a bar per line and where the total is heading. The other limits sit beside the latest invoices to download, and the plan closes the block as a slim strip. Upgrade turns solid only once usage reaches the warning line.",
  usage: `import { UsageBilling } from "agentic-ds-kit";

export function Billing({ plan, credits, nextInvoice, limits, invoices }) {
  return (
    <main className="layout-content">
      <UsageBilling
        plan={plan}              // { name, price, priceNote?, nextCharge?, paymentMethod?, upgradeTo?, fit? }
        allowance={credits}      // { title, used, limit, unit?, daily?, dailyCap?, overage?, … }
        upcoming={nextInvoice}   // InvoiceDocument fields + forecast?; lines may add value? and tone?
        limits={limits}          // UsageList items: { id, label, used, limit, unit? }[]
        invoices={invoices}      // { id, number, date, amount, status }[], newest first
        onUpgrade={() => openCheckout("scale")}
        onManagePayment={() => openBillingPortal()}
        onDownloadInvoice={(id) => download(id)}
        onViewInvoices={() => openInvoices()}
      />
    </main>
  );
}`,
};
