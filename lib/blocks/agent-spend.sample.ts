import type { AgentSpendPeriod, AgentSpendSpike, AgentSpendSplit } from "agentic-ds-kit";

/** Sample month for the AgentSpend docs: Northwind Billing on 9 December, heading past its $4,000 budget. */

const DAYS = Array.from({ length: 31 }, (_, index) => `${index + 1} Dec`);
const TODAY = 8;

export const SPEND_PERIOD: AgentSpendPeriod = {
  name: "December",
  labels: DAYS,
  today: TODAY,
  ranges: [
    { value: "month", label: "This month" },
    { value: "last", label: "Last month" },
    { value: "quarter", label: "Quarter" },
  ],
};

/** Spent per day, 1 to 9 Dec; 4 Dec and 7 Dec are the spikes. Running total below. */
const PER_DAY = [100, 120, 130, 380, 140, 150, 260, 160, 180];
export const SPEND_DAILY = PER_DAY.map((_, index) => PER_DAY.slice(0, index + 1).reduce((sum, value) => sum + value, 0));

export const SPEND_BUDGET = 4000;
export const SPEND_FORECAST_AMOUNT = 5180;

/** The forecast runs on from today's $1,620 to $5,180 on 31 Dec; it passes the budget on 24 Dec. */
export const SPEND_FORECAST = DAYS.map((_, index) =>
  index < TODAY ? undefined : Math.round(1620 + ((SPEND_FORECAST_AMOUNT - 1620) * (index - TODAY)) / (DAYS.length - 1 - TODAY)),
);
export const SPEND_OVER_ON = SPEND_FORECAST.findIndex((value) => value !== undefined && value > SPEND_BUDGET);

export const SPEND_SPLIT: AgentSpendSplit = {
  agent: [
    { id: "collections", label: "Collections agent", value: 612, previous: 434, meta: "3,420 runs" },
    { id: "invoice", label: "Invoice drafter", value: 438, previous: 413, meta: "2,310 runs" },
    { id: "dunning", label: "Dunning agent", value: 326, previous: 354, meta: "1,480 runs" },
    { id: "tax", label: "Tax checker", value: 164, previous: 161, meta: "960 runs" },
    { id: "credit", label: "Credit-note agent", value: 80, previous: 91, meta: "310 runs" },
  ],
  project: [
    { id: "ar", label: "Accounts receivable", value: 938, previous: 788, meta: "3 agents" },
    { id: "invoicing", label: "Invoicing", value: 518, previous: 504, meta: "2 agents" },
    { id: "compliance", label: "Tax and compliance", value: 164, previous: 161, meta: "1 agent" },
  ],
  model: [
    { id: "large", label: "Large model", value: 1012, previous: 822, meta: "4,120 runs" },
    { id: "small", label: "Small model", value: 608, previous: 631, meta: "4,360 runs" },
  ],
};

export const SPEND_SPIKES: AgentSpendSpike[] = [
  {
    id: "s-4dec",
    day: "4 Dec",
    agent: "Collections agent",
    amount: 248,
    usual: 45,
    cause: "1,140 runs retried 38 failed Stripe webhooks",
    status: "open",
  },
  {
    id: "s-7dec",
    day: "7 Dec",
    agent: "Invoice drafter",
    amount: 150,
    usual: 36,
    cause: "212 invoices redrafted after the VAT rate change",
    status: "expected",
  },
  {
    id: "s-2dec",
    day: "2 Dec",
    agent: "Tax checker",
    amount: 64,
    usual: 28,
    cause: "Quarterly VAT returns for 46 accounts, marked as expected by Priya Shah",
    status: "checked",
  },
];
