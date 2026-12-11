"use client";

import { useState } from "react";
import { AgentSpend, type AgentSpendSplitBy } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import {
  SPEND_BUDGET,
  SPEND_DAILY,
  SPEND_FORECAST,
  SPEND_FORECAST_AMOUNT,
  SPEND_OVER_ON,
  SPEND_PERIOD,
  SPEND_SPIKES,
  SPEND_SPLIT,
} from "@/lib/blocks/agent-spend.sample";

/**
 * AgentSpend on 9 December for a billing workspace heading past its budget. The range and split
 * switch in place, Mark expected moves a spike to Expected, and the other actions say what they
 * would open.
 */
export function AgentSpendDemo() {
  const [range, setRange] = useState("month");
  const [splitBy, setSplitBy] = useState<AgentSpendSplitBy>("agent");
  const [spikes, setSpikes] = useState(SPEND_SPIKES);
  const [note, setNote] = useState("");

  return (
    <>
      <AgentSpend
        subtitle="Northwind Billing · December so far, day 9 of 31 · what running agents costs the workspace"
        period={{ ...SPEND_PERIOD, range }}
        budget={{ amount: SPEND_BUDGET }}
        spent={{ amount: 1620, previousAverage: 130, compareLabel: "vs same days in Nov" }}
        forecast={{ amount: SPEND_FORECAST_AMOUNT, data: SPEND_FORECAST, overOn: SPEND_OVER_ON }}
        daily={SPEND_DAILY}
        split={SPEND_SPLIT}
        splitBy={splitBy}
        spikes={spikes}
        alertBody="Agents keep running past the budget. Raise it, or open the 4 Dec spike to see whether the retries are still going."
        spikesFooter="Without the 4 Dec spike, December lands at $4,980, still $980 over."
        onAdjustBudget={() => setNote("Budget settings would open")}
        onReviewSpike={(id) => setNote(`Spike ${id} would open`)}
        onMarkExpected={(id) => {
          setSpikes((list) => list.map((spike) => (spike.id === id ? { ...spike, status: "expected" } : spike)));
          setNote("Marked as expected");
        }}
        onSplitChange={setSplitBy}
        onRangeChange={setRange}
      />
      <p role="status" className={styles.srOnly}>
        {note}
      </p>
    </>
  );
}
