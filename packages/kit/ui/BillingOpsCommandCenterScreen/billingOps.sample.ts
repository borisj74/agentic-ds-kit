import type {
  BillingOpsActivity,
  BillingOpsApproval,
  BillingOpsAttentionItem,
  BillingOpsChart,
  BillingOpsIncident,
  BillingOpsMetric,
  BillingOpsRange,
  BillingOpsUser,
  BillingOpsWorkspace,
} from "./BillingOpsCommandCenterScreen.types";

export const SAMPLE_BILLING_OPS_WORKSPACE: BillingOpsWorkspace = { name: "Northwind" };
export const SAMPLE_BILLING_OPS_USER: BillingOpsUser = { name: "Alex Morgan", email: "alex@northwind.example" };

/** The four KPIs for each range. 30d is month to date: $1.24M billed, $186K overdue across 42 invoices. Sparklines are per-period amounts, so they move up and down. */
export const SAMPLE_BILLING_OPS_METRICS: Record<BillingOpsRange, BillingOpsMetric[]> = {
  today: [
    { id: "billed", label: "Billed", value: "$48.2K", delta: "+5.4%", trend: "up", goodWhen: "up", hint: "vs last Monday", sparkline: [4, 11, 2, 14, 6, 18, 9] },
    { id: "collected", label: "Collected", value: "$39.6K", delta: "−2.1%", trend: "down", goodWhen: "up", hint: "vs last Monday", sparkline: [3, 9, 1, 10, 7, 12, 8] },
    { id: "overdue", label: "Overdue", value: "$186K", delta: "+$12K", trend: "up", goodWhen: "down", hint: "42 invoices", sparkline: [172, 179, 170, 183, 176, 188, 186] },
    { id: "failed", label: "Failed payments", value: "3 runs", delta: "+3", trend: "up", goodWhen: "down", hint: "$486,700 not charged", sparkline: [0, 1, 0, 2, 1, 0, 3] },
  ],
  "7d": [
    { id: "billed", label: "Billed", value: "$296K", delta: "+6.8%", trend: "up", goodWhen: "up", hint: "vs last week", sparkline: [52, 32, 67, 25, 5, 6, 109] },
    { id: "collected", label: "Collected", value: "$251K", delta: "+1.2%", trend: "up", goodWhen: "up", hint: "vs last week", sparkline: [21, 49, 22, 66, 2, 3, 88] },
    { id: "overdue", label: "Overdue", value: "$186K", delta: "+9.4%", trend: "up", goodWhen: "down", hint: "42 invoices", sparkline: [170, 181, 168, 184, 174, 190, 186] },
    { id: "failed", label: "Failed payments", value: "3 runs", delta: "+2", trend: "up", goodWhen: "down", hint: "$486,700 not charged", sparkline: [0, 2, 1, 0, 1, 0, 3] },
  ],
  "30d": [
    { id: "billed", label: "Billed", value: "$1.24M", delta: "+8.2%", trend: "up", goodWhen: "up", hint: "vs October", sparkline: [140, 95, 180, 60, 210, 120, 175, 90, 230, 140] },
    { id: "collected", label: "Collected", value: "$1.05M", delta: "+3.1%", trend: "up", goodWhen: "up", hint: "vs October", sparkline: [120, 70, 160, 85, 150, 110, 190, 60, 170, 140] },
    { id: "overdue", label: "Overdue", value: "$186K", delta: "+12%", trend: "up", goodWhen: "down", hint: "42 invoices", sparkline: [150, 171, 158, 176, 163, 182, 169, 191, 178, 186] },
    { id: "failed", label: "Failed payments", value: "3 runs", delta: "+1", trend: "up", goodWhen: "down", hint: "$486,700 not charged", sparkline: [0, 2, 1, 0, 3, 1, 1, 2, 0, 3] },
  ],
};

/** Billed against Collected, cumulative, for each range: lumpy days (big runs, quiet weekends) so the gap opens and closes. */
export const SAMPLE_BILLING_OPS_CHART: Record<BillingOpsRange, BillingOpsChart> = {
  today: {
    labels: ["12 AM", "2 AM", "4 AM", "6 AM", "8 AM"],
    billed: [2100, 17900, 21400, 39800, 48200],
    collected: [900, 9800, 18600, 24100, 39600],
    title: "Collected trails billed by $8.6K",
  },
  "7d": {
    labels: ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"],
    billed: [52000, 84000, 151000, 176000, 181000, 187000, 296000],
    collected: [21000, 70000, 92000, 158000, 160000, 163000, 251000],
    title: "Collected trails billed by $45K",
  },
  "30d": {
    labels: ["Nov 3", "Nov 6", "Nov 9", "Nov 12", "Nov 15", "Nov 18", "Nov 21", "Nov 24", "Nov 27", "Nov 30"],
    billed: [95000, 310000, 355000, 580000, 640000, 860000, 915000, 1085000, 1130000, 1240000],
    collected: [60000, 180000, 330000, 410000, 600000, 650000, 830000, 880000, 960000, 1050000],
    title: "Collected trails billed by $190K",
  },
};

export const SAMPLE_BILLING_OPS_ATTENTION: BillingOpsAttentionItem[] = [
  {
    id: "run-2291",
    kind: "failed-run",
    severity: "critical",
    title: "Payment run PR-2291",
    detail: "Card processor timed out · 1,204 charges not sent",
    amount: 412800,
    meta: "6:14 AM",
    runId: "PR-2291",
    facts: [
      { label: "Started", value: "Today, 6:02 AM" },
      { label: "Charges", value: "1,204 not sent of 1,980" },
      { label: "Processor", value: "Stripe · card" },
      { label: "Agent", value: "Payments agent" },
    ],
    steps: [
      { id: "s1", label: "Collect due invoices", status: "done", duration: "41s" },
      { id: "s2", label: "Charge cards on file", status: "failed", duration: "11m 52s", sublabel: "Processor timed out after 776 charges" },
      { id: "s3", label: "Send receipts", status: "pending" },
      { id: "s4", label: "Post to ledger", status: "pending" },
    ],
  },
  {
    id: "run-2288",
    kind: "failed-run",
    severity: "high",
    title: "Payment run PR-2288",
    detail: "ACH file rejected by the bank · 86 debits",
    amount: 64300,
    meta: "Yesterday",
    runId: "PR-2288",
    facts: [
      { label: "Started", value: "Yesterday, 11:00 PM" },
      { label: "Debits", value: "86 rejected" },
      { label: "Processor", value: "Bank of the West · ACH" },
      { label: "Agent", value: "Payments agent" },
    ],
    steps: [
      { id: "s1", label: "Build ACH file", status: "done", duration: "8s" },
      { id: "s2", label: "Upload to bank", status: "failed", duration: "2s", sublabel: "Rejected: batch header date is in the past" },
      { id: "s3", label: "Post to ledger", status: "pending" },
    ],
  },
  {
    id: "run-2285",
    kind: "failed-run",
    severity: "medium",
    title: "Payment run PR-2285",
    detail: "12 cards expired · retry after card update",
    amount: 9600,
    meta: "Nov 28",
    runId: "PR-2285",
    facts: [
      { label: "Started", value: "Nov 28, 6:00 AM" },
      { label: "Charges", value: "12 declined, expired card" },
      { label: "Agent", value: "Payments agent" },
    ],
    steps: [
      { id: "s1", label: "Collect due invoices", status: "done", duration: "12s" },
      { id: "s2", label: "Charge cards on file", status: "failed", duration: "1m 4s", sublabel: "12 cards expired" },
      { id: "s3", label: "Send receipts", status: "pending" },
    ],
  },
  {
    id: "dispute-acme",
    kind: "dispute",
    severity: "high",
    title: "Acme Logistics",
    detail: "Disputes INV-1048 · says seats were cut in October",
    amount: 24900,
    meta: "Reply due in 2 days",
    customerId: "acme",
    facts: [
      { label: "Invoice", value: "INV-1048 · Nov 1" },
      { label: "Reason", value: "Seats billed after downgrade" },
      { label: "Reply due", value: "Dec 2" },
      { label: "Owner", value: "Priya Shah" },
    ],
  },
  {
    id: "dispute-harbor",
    kind: "dispute",
    severity: "medium",
    title: "Harbor Dental",
    detail: "Card chargeback · product not received",
    amount: 4200,
    meta: "Reply due in 6 days",
    customerId: "harbor",
    facts: [
      { label: "Invoice", value: "INV-1102 · Nov 8" },
      { label: "Reason", value: "Chargeback: product not received" },
      { label: "Reply due", value: "Dec 6" },
    ],
  },
  {
    id: "dispute-pine",
    kind: "dispute",
    severity: "medium",
    title: "Pinecrest Clinics",
    detail: "Questions a late fee on INV-1077",
    amount: 350,
    meta: "Reply due in 9 days",
    customerId: "pinecrest",
    facts: [
      { label: "Invoice", value: "INV-1077 · Oct 28" },
      { label: "Reason", value: "Late fee charged in error" },
    ],
  },
  {
    id: "overdue-kestrel",
    kind: "overdue",
    severity: "critical",
    title: "Kestrel Freight",
    detail: "5 invoices · oldest INV-2211",
    amount: 38400,
    meta: "41 days late",
    customerId: "kestrel",
    facts: [
      { label: "Balance", value: "$38,400" },
      { label: "Oldest invoice", value: "INV-2211 · Oct 20" },
      { label: "Last reminder", value: "Nov 24 · no reply" },
      { label: "Owner", value: "Jordan Lee" },
    ],
  },
  {
    id: "overdue-bluebird",
    kind: "overdue",
    severity: "high",
    title: "Bluebird Cafe",
    detail: "3 invoices · card declined twice",
    amount: 21700,
    meta: "28 days late",
    customerId: "bluebird",
    facts: [
      { label: "Balance", value: "$21,700" },
      { label: "Oldest invoice", value: "INV-2190 · Nov 2" },
      { label: "Last reminder", value: "Nov 27" },
    ],
  },
  {
    id: "overdue-summit",
    kind: "overdue",
    severity: "high",
    title: "Summit Outdoor",
    detail: "2 invoices · promised to pay Dec 1",
    amount: 17250,
    meta: "19 days late",
    customerId: "summit",
    facts: [
      { label: "Balance", value: "$17,250" },
      { label: "Oldest invoice", value: "INV-2238 · Nov 11" },
      { label: "Promise to pay", value: "Dec 1" },
    ],
  },
  {
    id: "overdue-orbit",
    kind: "overdue",
    severity: "medium",
    title: "Orbit Media",
    detail: "1 invoice · first time late",
    amount: 9800,
    meta: "12 days late",
    customerId: "orbit",
    facts: [
      { label: "Balance", value: "$9,800" },
      { label: "Oldest invoice", value: "INV-2260 · Nov 18" },
    ],
  },
];

/** PR-2291 failed: the run and the accounts it was charging. */
export const SAMPLE_BILLING_OPS_INCIDENT: BillingOpsIncident = {
  runId: "run-2291",
  title: "Payment run PR-2291 failed",
  description: "The card processor timed out at 6:14 AM. 1,204 charges worth $412,800 were not sent. Kestrel Freight and Bluebird Cafe are in the run.",
  affectedIds: ["run-2291", "overdue-kestrel", "overdue-bluebird"],
};

export const SAMPLE_BILLING_OPS_APPROVALS: BillingOpsApproval[] = [
  {
    id: "ap-retry-2291",
    attentionId: "run-2291",
    agent: "Payments agent",
    title: "Retry PR-2291 on the backup processor",
    description: "The card processor timed out at 6:14 AM. 1,204 charges ($412,800) were not sent; 776 went out. The backup processor is healthy.",
    risk: "high",
    action: {
      kind: "command",
      command: "payments retry-run PR-2291 --processor backup --only-unsent",
      target: "Stripe · backup",
      note: "1,204 charges · $412,800 · the 776 already sent are skipped",
    },
    requestedAt: "08:02",
  },
  {
    id: "ap-writeoff-bluebird",
    attentionId: "overdue-bluebird",
    agent: "Collections agent",
    title: "Write off $1,840 for Bluebird Cafe?",
    description: "INV-2154 is 96 days late and two cards on file have failed.",
    risk: "high",
    action: { kind: "command", command: "ledger write-off INV-2154 --amount 1840.00 --reason uncollectable" },
    facts: [
      { label: "Will do", value: "Close INV-2154 as bad debt" },
      { label: "Why high", value: "Can't be undone after the books close" },
    ],
    requestedAt: "21 min ago",
  },
  {
    id: "ap-pause-acme",
    attentionId: "dispute-acme",
    agent: "Dunning agent",
    title: "Pause dunning for Acme Logistics while the dispute is open?",
    risk: "medium",
    action: { kind: "command", command: "dunning pause --customer acme --until dispute-closed" },
    facts: [
      { label: "Will do", value: "Stop reminders for INV-1048 until the dispute closes" },
      { label: "Why medium", value: "Other invoices for Acme keep their reminders" },
    ],
    requestedAt: "34 min ago",
  },
  {
    id: "ap-refund-harbor",
    attentionId: "dispute-harbor",
    agent: "Refunds agent",
    title: "Refund $420 to Harbor Dental?",
    risk: "medium",
    action: { kind: "command", command: "payments refund ch_3QpL9 --amount 420.00 --reason duplicate" },
    facts: [
      { label: "Will do", value: "Refund a duplicate charge on Nov 8" },
      { label: "Why medium", value: "Money leaves the account" },
    ],
    requestedAt: "1 h ago",
  },
  {
    id: "ap-notice-kestrel",
    attentionId: "overdue-kestrel",
    agent: "Collections agent",
    title: "Send a final notice to Kestrel Freight?",
    risk: "low",
    action: { kind: "command", command: "email send final-notice --customer kestrel --invoices INV-2211,INV-2219" },
    facts: [
      { label: "Will do", value: "Email ap@kestrel.example the final notice for 5 invoices" },
      { label: "Why low", value: "An email only; no money moves" },
    ],
    requestedAt: "2 h ago",
  },
];

/** The approvals after the lead has approved all five. */
export const SAMPLE_BILLING_OPS_APPROVALS_CLEARED: BillingOpsApproval[] = SAMPLE_BILLING_OPS_APPROVALS.map((approval) => ({
  ...approval,
  status: "approved",
}));

const COLLECTIONS = { id: "collections", name: "Collections agent", initials: "CA" };
const PAYMENTS = { id: "payments", name: "Payments agent", initials: "PA" };
const DUNNING = { id: "dunning", name: "Dunning agent", initials: "DA" };

export const SAMPLE_BILLING_OPS_ACTIVITY: BillingOpsActivity[] = [
  {
    id: "act-1",
    at: "2026-11-30T08:02:00",
    agent: PAYMENTS,
    sentence: "Asked to retry PR-2291 on the backup processor",
    meta: "Payments agent · Stripe · Morning card run · Waiting on you",
    reason: "The primary processor is still timing out.",
  },
  {
    id: "act-2",
    at: "2026-11-30T07:48:00",
    agent: COLLECTIONS,
    sentence: "Sent 14 reminders for invoices 7 days late",
    meta: "Collections agent · Gmail · Overdue follow-up · On its own",
    state: "final",
    note: "Sent; reminders can't be unsent.",
  },
  {
    id: "act-3",
    at: "2026-11-30T07:31:00",
    agent: DUNNING,
    sentence: "Moved Summit Outdoor to a payment plan",
    meta: "Dunning agent · Billing · Promise to pay · Allowed by Priya Shah",
    reason: "They promised to pay on Dec 1.",
  },
  {
    id: "act-4",
    at: "2026-11-30T06:14:00",
    agent: PAYMENTS,
    sentence: "Stopped PR-2291 after the processor timed out",
    meta: "Payments agent · Stripe · Morning card run · On its own",
    reason: "776 charges went out; the rest wait for a retry.",
  },
  {
    id: "act-5",
    at: "2026-11-29T23:02:00",
    agent: PAYMENTS,
    sentence: "Flagged the rejected ACH file for PR-2288",
    meta: "Payments agent · Bank of the West · Nightly ACH · On its own",
  },
];
