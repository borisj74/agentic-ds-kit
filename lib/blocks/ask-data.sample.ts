import type { AskDataRow, ChatStep } from "agentic-ds-kit";

/** Sample answer for the AskData docs: credit notes issued in November, by reason. */

export const ASK_DATA_QUESTION = {
  content: "How much did we credit back to customers in November, and why?",
  timestamp: "09:14",
};

export const ASK_DATA_STEPS: ChatStep[] = [
  { label: "Found the credit notes table in Stripe", status: "done", durationMs: 400 },
  { label: "Read 61 credit notes for November", status: "done", durationMs: 1300 },
  { label: "Grouped them by reason", status: "done", durationMs: 900 },
  { label: "Checked the reasons add up to the total", status: "done", durationMs: 600 },
];

export const ASK_DATA_LEAD = "Here is November by reason. Billing errors lead, and the 12 Nov outage added $5,240 on its own.";

export const ASK_DATA_ROWS: AskDataRow[] = [
  { label: "Billing error", value: 7860, meta: "22 notes" },
  { label: "Service outage, 12 Nov", value: 5240, meta: "14 notes" },
  { label: "Goodwill", value: 3180, meta: "17 notes" },
  { label: "Duplicate charge", value: 2140, meta: "8 notes" },
];

export const ASK_DATA_QUERY = `select reason, count(*) as notes, sum(amount) / 100 as usd
from stripe.credit_notes
where status = 'issued' and currency = 'usd'
  and created between '2026-11-01' and '2026-11-30'
group by reason
order by usd desc`;

export const ASK_DATA_FILTERS = ["Created 1–30 Nov 2026", "Status is issued", "Currency is USD"];

/** Whole dollars with a thousands separator, like $7,860. */
export const formatUsd = (value: number) => `$${value.toLocaleString("en-US")}`;
