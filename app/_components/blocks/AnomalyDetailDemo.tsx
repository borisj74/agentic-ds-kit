"use client";

import { useState } from "react";
import { AnomalyDetail, type AnomalyStatus } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import {
  ANOMALY_ALTERNATIVES,
  ANOMALY_CAUSE,
  ANOMALY_CHART,
  ANOMALY_DEADLINE,
  ANOMALY_EVIDENCE,
  ANOMALY_IMPACT,
  ANOMALY_LEAD,
} from "@/lib/blocks/anomaly-detail.sample";

/**
 * AnomalyDetail with EU-West usage that stopped reaching billing. Review fix moves the anomaly to
 * Fixing and Not the cause dismisses it, so the actions go away as they would after a decision.
 * Check now announces the check it would start.
 */
export function AnomalyDetailDemo() {
  const [status, setStatus] = useState<AnomalyStatus>("open");
  const [note, setNote] = useState("");

  return (
    <>
      <AnomalyDetail
        title="EU-West usage stopped reaching billing"
        lead={ANOMALY_LEAD}
        deadline={ANOMALY_DEADLINE}
        agent="Usage watcher"
        status={status}
        severity="high"
        chart={ANOMALY_CHART}
        impact={ANOMALY_IMPACT}
        cause={ANOMALY_CAUSE}
        evidence={ANOMALY_EVIDENCE}
        alternatives={ANOMALY_ALTERNATIVES}
        onReviewFix={() => {
          setStatus("fixing");
          setNote("Fix opened for review");
        }}
        onRejectCause={() => {
          setStatus("dismissed");
          setNote("Cause rejected");
        }}
        onCheckAlternative={(id) => {
          const row = ANOMALY_ALTERNATIVES.find((item) => item.id === id);
          setNote(`Checking ${row ? row.label : id}`);
        }}
      />
      <p role="status" className={styles.srOnly}>
        {note}
      </p>
    </>
  );
}
