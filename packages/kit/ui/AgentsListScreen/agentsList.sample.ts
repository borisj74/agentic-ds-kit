import { BellRing, ChartLine, HandCoins, Inbox, LifeBuoy, Percent, Repeat, Undo2 } from "lucide-react";
import type { AgentsListAgent, AgentsListUser, AgentsListWorkspace } from "./AgentsListScreen.types";

/* A fixed clock for the sample, so "at" sorts the same on the server and in the browser. */
const NOW = Date.UTC(2026, 10, 20, 14, 0);
const MIN = 60_000;

/* Each person has their own Avatar tone, with one warm tone (Rio). Lee shares info with Dana; their
   rows never sit side by side. Alex keeps success, the tint the app nav's account row picks from the name. */
type Owner = AgentsListAgent["owner"];
const DANA: Owner = { name: "Dana Whit", email: "dana@northwind.example", tone: "info" };
const SAM: Owner = { name: "Sam Okafor", email: "sam@northwind.example", tone: "neutral" };
const LEE: Owner = { name: "Lee Park", email: "lee@northwind.example", tone: "info" };
const RIO: Owner = { name: "Rio Santos", email: "rio@northwind.example", tone: "accent" };
const ALEX: Owner = { name: "Alex Morgan", email: "alex@northwind.example", tone: "success" };

const STANDARD_PERMISSIONS: AgentsListAgent["permissions"] = [
  { id: "read", label: "Read invoices and customers", level: "auto" },
  { id: "email", label: "Email customers", level: "ask" },
  { id: "refund", label: "Refund above $250", level: "never" },
];

/** Dunning when it waits on a plan review: the Default sample. Its issue puts the page's warning Alert on the default view. */
const DUNNING: AgentsListAgent = {
  id: "dunning",
  name: "Dunning",
  job: "Retries failed payments and sends reminders",
  icon: BellRing,
  status: "needs-attention",
  owner: DANA,
  model: "Balanced",
  created: "Created Feb 11",
  lastRun: { when: "2 h ago", at: NOW - 120 * MIN, result: "succeeded", runId: "run-dn-311" },
  successRate: 91,
  cost: 164.3,
  stats: { runs: 212, avgTime: "1m 05s" },
  recentRuns: [
    { id: "run-dn-311", title: "Retried 14 failed payments", when: "2 h ago", result: "succeeded", duration: "1m 12s" },
    { id: "run-dn-310", title: "Sent 9 second reminders", when: "Today, 08:00", result: "succeeded", duration: "48s" },
    { id: "run-dn-309", title: "Retried 6 failed payments", when: "Yesterday", result: "succeeded", duration: "1m 02s" },
  ],
  pendingPlan: { id: "plan-dn-12", title: "Move retries to the customer's local morning", steps: 4, proposedAt: "13:40" },
  permissions: [
    { id: "retry", label: "Retry a failed card payment", level: "auto" },
    { id: "email", label: "Email a payment reminder", level: "auto" },
    { id: "pause", label: "Pause a subscription", level: "ask" },
  ],
  issue: "A plan waits for your OK: move retries to the customer's local morning.",
};

/** Dunning when it fails: three of its last five runs hit the payment provider's rate limit. */
export const SAMPLE_DUNNING_FAILING: AgentsListAgent = {
  ...DUNNING,
  lastRun: { when: "18 min ago", at: NOW - 18 * MIN, result: "failed", runId: "run-dn-314" },
  successRate: 40,
  recentRuns: [
    { id: "run-dn-314", title: "Retry failed payments", when: "18 min ago", result: "failed", duration: "22s" },
    { id: "run-dn-313", title: "Retry failed payments", when: "1 h ago", result: "failed", duration: "19s" },
    { id: "run-dn-312", title: "Sent 9 second reminders", when: "2 h ago", result: "succeeded", duration: "51s" },
    { id: "run-dn-311", title: "Retry failed payments", when: "3 h ago", result: "failed", duration: "24s" },
    { id: "run-dn-310", title: "Retried 14 failed payments", when: "Today, 08:00", result: "succeeded", duration: "1m 12s" },
  ],
  pendingPlan: undefined,
  issue: "3 of its last 5 runs failed: the payment provider returned a rate limit, so 41 retries wait.",
};

/** Eight Northwind billing agents: six on (one needs attention), one paused, one draft. */
export const SAMPLE_AGENTS: AgentsListAgent[] = [
  {
    id: "collections",
    name: "Collections",
    job: "Chases overdue invoices and logs promises to pay",
    icon: HandCoins,
    status: "active",
    owner: DANA,
    model: "Balanced",
    created: "Created Jan 8",
    lastRun: { when: "12 min ago", at: NOW - 12 * MIN, result: "succeeded", runId: "run-co-882" },
    successRate: 97,
    cost: 184.2,
    stats: { runs: 486, avgTime: "1m 40s" },
    recentRuns: [
      { id: "run-co-882", title: "Followed up on 23 overdue invoices", when: "12 min ago", result: "succeeded", duration: "2m 10s" },
      { id: "run-co-881", title: "Logged 4 promises to pay", when: "1 h ago", result: "succeeded", duration: "1m 32s" },
      { id: "run-co-880", title: "Followed up on 18 overdue invoices", when: "3 h ago", result: "failed", duration: "41s" },
    ],
    permissions: STANDARD_PERMISSIONS,
  },
  {
    id: "refunds",
    name: "Refunds",
    job: "Checks refund requests against policy and issues them",
    icon: Undo2,
    status: "active",
    owner: SAM,
    model: "Balanced",
    created: "Created Jan 15",
    lastRun: { when: "34 min ago", at: NOW - 34 * MIN, result: "succeeded", runId: "run-rf-240" },
    successRate: 99,
    cost: 96.4,
    stats: { runs: 152, avgTime: "48s" },
    recentRuns: [
      { id: "run-rf-240", title: "Issued 3 refunds under $250", when: "34 min ago", result: "succeeded", duration: "52s" },
      { id: "run-rf-239", title: "Sent 1 refund for approval", when: "2 h ago", result: "succeeded", duration: "40s" },
    ],
    permissions: [
      { id: "read", label: "Read payments and orders", level: "auto" },
      { id: "refund-small", label: "Refund up to $250", level: "auto" },
      { id: "refund", label: "Refund above $250", level: "ask" },
    ],
  },
  {
    id: "subscriptions",
    name: "Subscriptions",
    job: "Applies plan changes, upgrades and proration",
    icon: Repeat,
    status: "active",
    owner: LEE,
    model: "Deep",
    created: "Created Feb 2",
    lastRun: { when: "1 h ago", at: NOW - 60 * MIN, result: "succeeded", runId: "run-su-127" },
    successRate: 95,
    cost: 142.75,
    stats: { runs: 98, avgTime: "2m 05s" },
    recentRuns: [
      { id: "run-su-127", title: "Applied 6 upgrades with proration", when: "1 h ago", result: "succeeded", duration: "2m 22s" },
      { id: "run-su-126", title: "Moved 2 plans to yearly", when: "Today, 09:15", result: "succeeded", duration: "1m 48s" },
    ],
    permissions: STANDARD_PERMISSIONS,
  },
  {
    id: "invoice-intake",
    name: "Invoice intake",
    job: "Reads supplier invoices and drafts bills for review",
    icon: Inbox,
    status: "active",
    owner: ALEX,
    model: "Balanced",
    created: "Created Mar 4",
    lastRun: { when: "Running now", at: NOW, result: "running", runId: "run-ii-604" },
    successRate: 92,
    cost: 211.3,
    stats: { runs: 344, avgTime: "1m 15s" },
    recentRuns: [
      { id: "run-ii-604", title: "Reading 12 supplier invoices", when: "Running now", result: "running" },
      { id: "run-ii-603", title: "Drafted 8 bills", when: "45 min ago", result: "succeeded", duration: "1m 10s" },
    ],
    permissions: [
      { id: "read", label: "Read the invoices inbox", level: "auto" },
      { id: "draft", label: "Draft a bill", level: "auto" },
      { id: "post", label: "Post a bill to the ledger", level: "ask" },
    ],
  },
  {
    id: "revenue-reports",
    name: "Revenue reports",
    job: "Builds the weekly MRR and churn report",
    icon: ChartLine,
    status: "active",
    owner: RIO,
    model: "Deep",
    created: "Created Dec 12",
    lastRun: { when: "Yesterday", at: NOW - 22 * 60 * MIN, result: "succeeded", runId: "run-rr-047" },
    successRate: 100,
    cost: 38.9,
    stats: { runs: 4, avgTime: "6m 30s" },
    recentRuns: [
      { id: "run-rr-047", title: "Weekly MRR and churn report", when: "Yesterday", result: "succeeded", duration: "6m 12s" },
    ],
    permissions: [
      { id: "read", label: "Read revenue data", level: "auto" },
      { id: "share", label: "Share a report outside Finance", level: "ask" },
    ],
  },
  DUNNING,
  {
    id: "tax",
    name: "Tax",
    job: "Works out sales tax and VAT on each invoice",
    icon: Percent,
    status: "draft",
    owner: ALEX,
    model: "Balanced",
    created: "Created today",
    cost: 0,
    permissions: [{ id: "read", label: "Read invoices", level: "auto" }],
  },
  {
    id: "support-triage",
    name: "Support triage",
    job: "Sorts billing tickets and drafts replies",
    icon: LifeBuoy,
    status: "paused",
    owner: SAM,
    model: "Swift",
    created: "Created Jan 22",
    lastRun: { when: "3 days ago", at: NOW - 3 * 24 * 60 * MIN, result: "succeeded", runId: "run-st-930" },
    successRate: 94,
    cost: 12.6,
    stats: { runs: 61, avgTime: "35s" },
    recentRuns: [
      { id: "run-st-930", title: "Sorted 31 tickets", when: "3 days ago", result: "succeeded", duration: "38s" },
    ],
    permissions: [
      { id: "read", label: "Read billing tickets", level: "auto" },
      { id: "reply", label: "Send a reply", level: "ask" },
    ],
  },
];

/** The same agents with Dunning failing: the Needs attention sample. */
export const SAMPLE_AGENTS_FAILING: AgentsListAgent[] = SAMPLE_AGENTS.map((agent) =>
  agent.id === "dunning" ? SAMPLE_DUNNING_FAILING : agent,
);

/** A starter in Start a new agent: what the New agent setup Drawer fills in. Blank fills in nothing. */
export interface AgentsListStarter {
  id: string;
  name: string;
  job: string;
  icon: AgentsListAgent["icon"];
  model: string;
  permissions: NonNullable<AgentsListAgent["permissions"]>;
}

/** The four Northwind billing starters, with the permissions each one suggests. */
export const AGENT_STARTERS: AgentsListStarter[] = [
  {
    id: "dunning",
    name: "Dunning",
    job: "Retries failed payments and sends reminders",
    icon: BellRing,
    model: "Balanced",
    permissions: [
      { id: "retry", label: "Retry a failed card payment", level: "auto" },
      { id: "email", label: "Email a payment reminder", level: "auto" },
      { id: "pause", label: "Pause a subscription", level: "ask" },
    ],
  },
  {
    id: "collections",
    name: "Collections",
    job: "Chases overdue invoices and logs promises to pay",
    icon: HandCoins,
    model: "Balanced",
    permissions: STANDARD_PERMISSIONS,
  },
  {
    id: "refunds",
    name: "Refunds",
    job: "Checks refund requests against policy and issues them",
    icon: Undo2,
    model: "Balanced",
    permissions: [
      { id: "read", label: "Read payments and orders", level: "auto" },
      { id: "refund-small", label: "Refund up to $250", level: "auto" },
      { id: "refund", label: "Refund above $250", level: "ask" },
    ],
  },
  {
    id: "invoice-intake",
    name: "Invoice intake",
    job: "Reads supplier invoices and drafts bills for review",
    icon: Inbox,
    model: "Balanced",
    permissions: [
      { id: "read", label: "Read the invoices inbox", level: "auto" },
      { id: "draft", label: "Draft a bill", level: "auto" },
      { id: "post", label: "Post a bill to the ledger", level: "ask" },
    ],
  },
];

export const SAMPLE_AGENTS_WORKSPACE: AgentsListWorkspace = { name: "Northwind" };
export const SAMPLE_AGENTS_USER: AgentsListUser = { name: "Alex Morgan", email: "alex@northwind.example" };
