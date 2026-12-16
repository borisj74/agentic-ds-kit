import type { AgentSetupDryRun, AgentSetupPart, AutonomyStop, SetupTask } from "agentic-ds-kit";

/** Sample for the AgentSetup docs: Northwind Ledger's new Dunning agent, rehearsed on 9 Nov – 8 Dec. */
export const AGENT_SETUP_SENTENCE: AgentSetupPart[] = [
  "Every",
  {
    kind: "select",
    id: "cadence",
    ariaLabel: "How often it runs",
    value: "weekday",
    options: [
      { value: "day", label: "day" },
      { value: "weekday", label: "weekday" },
      { value: "monday", label: "Monday" },
    ],
  },
  "at",
  { kind: "time", id: "time", ariaLabel: "Time it runs", value: "09:00", zone: "London" },
  "it reads overdue invoices in",
  {
    kind: "select",
    id: "source",
    ariaLabel: "Where it reads invoices",
    value: "stripe",
    options: [
      { value: "stripe", label: "Stripe", dot: "success", description: "Connected" },
      { value: "xero", label: "Xero", dot: "neutral", description: "Not connected" },
    ],
  },
  "and emails a reminder at",
  { kind: "tags", id: "days", ariaLabel: "Days overdue to send a reminder", value: ["3", "10", "20"] },
  "days overdue from",
  {
    kind: "select",
    id: "from",
    ariaLabel: "Send reminders from",
    value: "billing",
    options: [
      { value: "billing", label: "billing@northwind.example", dot: "success", description: "Connected" },
      { value: "accounts", label: "accounts@northwind.example", dot: "success", description: "Connected" },
    ],
  },
  "then pauses anyone with an open dispute in",
  {
    kind: "select",
    id: "disputes",
    ariaLabel: "Where it checks for disputes",
    value: "zendesk",
    options: [
      { value: "zendesk", label: "Zendesk", dot: "success", description: "Connected" },
      { value: "intercom", label: "Intercom", dot: "neutral", description: "Not connected" },
    ],
  },
  "and asks",
  {
    kind: "select",
    id: "approver",
    ariaLabel: "Who it asks",
    value: "priya",
    options: [
      { value: "priya", label: "Priya", avatar: { initials: "PS" }, description: "Priya Shah" },
      { value: "sam", label: "Sam", avatar: { initials: "SO" }, description: "Sam Okafor" },
    ],
  },
  "before anything over",
  { kind: "currency", id: "approvalOver", ariaLabel: "Amount that always asks", value: 5000, currency: "USD", min: 0 },
];

export const AGENT_SETUP_LIMITS: AgentSetupPart[] = [
  "It stops a run at",
  { kind: "currency", id: "runLimit", ariaLabel: "Spend limit per run", value: 2, currency: "USD", min: 0 },
  "and sends at most",
  { kind: "number", id: "dailyLimit", ariaLabel: "Most emails a day", value: 200, min: 1, max: 1000 },
  "emails a day.",
];

export const AGENT_SETUP_SETTINGS_SUMMARY = "reply-to billing@ · quiet 18:00-08:00 · tone friendly · 2 more";

export const AGENT_SETUP_AUTONOMY: AutonomyStop[] = [
  { id: "ask", label: "Ask always", description: "Drafts every reminder and waits for your OK before sending." },
  {
    id: "risk",
    label: "Ask on high risk",
    description: "Sends routine reminders on its own. Asks before anything over $5,000 or a customer it hasn't emailed before.",
  },
  { id: "tell", label: "Act and tell me", description: "Sends every reminder it is allowed to, then posts a daily summary." },
  { id: "run", label: "Act until I stop", description: "Runs every step without pausing until you turn it off." },
];

export const AGENT_SETUP_DRY_RUN: AgentSetupDryRun = {
  period: "Dry run on 9 Nov – 8 Dec · 48 overdue invoices · nothing sent",
  counts: { all: 48, send: 31, ask: 3, pause: 6, skip: 8 },
  checks: [
    { id: "no-paid", label: "No reminder to a paid invoice", passed: true },
    { id: "disputes", label: "Every open dispute paused", passed: true },
    { id: "limits", label: "Stays under 200 emails a day", passed: true },
  ],
  actions: [
    {
      id: "inv-0981",
      kind: "send",
      day: "Mon 7 Dec · 09:00",
      summary: "Would send reminder 2 to",
      party: "Acme Co",
      reference: "INV-2026-0981",
      amount: "$1,240.00",
      preview: {
        to: "accounts@acme.example",
        from: "billing@northwind.example",
        subject: "INV-2026-0981 is 10 days overdue",
        body: [
          "Hi Dana, a quick reminder that invoice INV-2026-0981 for $1,240.00 was due on 26 Nov. You can pay it from the link below, or reply if something on it looks wrong and we'll hold further reminders.",
          "Thanks, Northwind Ledger billing",
        ],
        note: "Written from your sentence · reminder 2 of 3 · would send Mon 7 Dec, 09:00",
      },
    },
    {
      id: "inv-0954",
      kind: "ask",
      day: "Mon 7 Dec · 09:00",
      summary: "Would ask Priya before reminding",
      party: "Brightline Ltd",
      detail: "over $5,000",
      reference: "INV-2026-0954",
      amount: "$7,800.00",
      preview: {
        to: "ap@brightline.example",
        from: "billing@northwind.example",
        subject: "INV-2026-0954 is 3 days overdue",
        body: ["Hi, a reminder that invoice INV-2026-0954 for $7,800.00 was due on 4 Dec.", "Thanks, Northwind Ledger billing"],
        note: "Held for Priya · over $5,000 · reminder 1 of 3",
      },
    },
    {
      id: "inv-0932",
      kind: "pause",
      day: "Mon 7 Dec · 09:00",
      summary: "Would pause",
      party: "Tern Logistics",
      detail: "open dispute, Zendesk #4502",
      reference: "INV-2026-0932",
      amount: "$2,310.00",
    },
    {
      id: "inv-0990",
      kind: "send",
      day: "Fri 4 Dec · 09:00",
      summary: "Would send reminder 1 to",
      party: "Kestrel Foods",
      reference: "INV-2026-0990",
      amount: "$560.00",
      preview: {
        to: "finance@kestrel.example",
        from: "billing@northwind.example",
        subject: "INV-2026-0990 is 3 days overdue",
        body: ["Hi, a friendly reminder that invoice INV-2026-0990 for $560.00 was due on 1 Dec.", "Thanks, Northwind Ledger billing"],
        note: "Written from your sentence · reminder 1 of 3 · would send Fri 4 Dec, 09:00",
      },
    },
    {
      id: "inv-0977",
      kind: "skip",
      day: "Fri 4 Dec · 09:00",
      summary: "Would skip",
      party: "Halden & Co",
      detail: "paid in Stripe on 2 Dec",
      reference: "INV-2026-0977",
      amount: "$890.00",
    },
  ],
};

/** Rows a second dry run adds, for the demo's Replay. */
export const AGENT_SETUP_RERUN_ACTIONS: AgentSetupDryRun["actions"] = [
  {
    id: "inv-1003",
    kind: "send",
    day: "Mon 7 Dec · 09:00",
    summary: "Would send reminder 1 to",
    party: "Orbit Studio",
    reference: "INV-2026-1003",
    amount: "$420.00",
  },
];

export const AGENT_SETUP_TASKS: SetupTask[] = [
  { id: "say", label: "Say what it does", description: "One sentence, 3 checks", status: "done" },
  { id: "connect", label: "Connect Stripe, Gmail and Zendesk", description: "3 connected · tested 10:40", status: "done" },
  { id: "autonomy", label: "Set autonomy and limits", description: "Ask on high risk · $2.00 a run", status: "done" },
  { id: "schedule", label: "Choose when it runs", description: "Weekdays 09:00 London · first Mon 14 Dec", status: "done" },
  { id: "rehearse", label: "Rehearse on last month", description: "48 invoices · 3 would wait for you", status: "done" },
];
