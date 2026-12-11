"use client";

import { useState } from "react";
import { InvoiceAdjustment } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import {
  ADJUSTMENT_EFFECTS,
  ADJUSTMENT_EVIDENCE,
  ADJUSTMENT_INVOICE,
  ADJUSTMENT_NOTE,
  ADJUSTMENT_REASON,
} from "@/lib/blocks/invoice-adjustment.sample";

/**
 * InvoiceAdjustment with Acme's November invoice: one seat line struck through and replaced. The actions have
 * nowhere to go in the docs, so each one says what it would do in the live status line.
 */
export function InvoiceAdjustmentDemo() {
  const [status, setStatus] = useState("");

  return (
    <>
      <InvoiceAdjustment
        title="Credit $57.60 on Acme's November invoice?"
        agent="Credit note drafter"
        time="10:42"
        invoice={ADJUSTMENT_INVOICE}
        onDownload={() => setStatus(`Would download ${ADJUSTMENT_INVOICE.number}`)}
        reason={ADJUSTMENT_REASON}
        evidence={ADJUSTMENT_EVIDENCE}
        onOpenEvidence={(id) => {
          const item = ADJUSTMENT_EVIDENCE.find((entry) => entry.id === id);
          setStatus(`Would open ${item?.title ?? id}`);
        }}
        effects={ADJUSTMENT_EFFECTS}
        effectsNote={ADJUSTMENT_NOTE}
        onReject={() => setStatus("Would reject the credit note")}
        onEdit={() => setStatus("Would open the draft credit note to edit")}
        onIssue={() => setStatus("Would issue CN-2026-0042 for $57.60")}
      />
      <p role="status" className={styles.srOnly}>
        {status}
      </p>
    </>
  );
}
