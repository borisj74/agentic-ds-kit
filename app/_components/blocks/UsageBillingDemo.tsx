"use client";

import { useState } from "react";
import { UsageBilling } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import { USAGE_ALLOWANCE, USAGE_INVOICES, USAGE_LIMITS, USAGE_PLAN, USAGE_UPCOMING } from "@/lib/blocks/usage-billing.sample";

/**
 * UsageBilling with Northwind on Business, over its credit limit late in the period: the next invoice estimate first,
 * the plan strip last. The actions have nowhere to go in the docs, so each one says what it would do in the live status
 * line.
 */
export function UsageBillingDemo() {
  const [status, setStatus] = useState("");

  return (
    <>
      <UsageBilling
        plan={USAGE_PLAN}
        allowance={USAGE_ALLOWANCE}
        upcoming={USAGE_UPCOMING}
        limits={USAGE_LIMITS}
        invoices={USAGE_INVOICES}
        description="Business plan · November so far, and what the next invoice will be."
        onUpgrade={() => setStatus("Would open checkout for the Scale plan")}
        onManagePayment={() => setStatus("Would open the payment method settings")}
        onDownloadInvoice={(id) => {
          const invoice = USAGE_INVOICES.find((item) => item.id === id);
          setStatus(`Would download ${invoice?.number ?? id}`);
        }}
        onViewInvoices={() => setStatus("Would open all invoices")}
      />
      <p role="status" className={styles.srOnly}>
        {status}
      </p>
    </>
  );
}
