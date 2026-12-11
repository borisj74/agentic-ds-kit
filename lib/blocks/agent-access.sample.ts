import type { AgentAccessActivity, AgentAccessHistoryItem, AgentAccessSystem, AgentAccessText } from "agentic-ds-kit";

/** Sample for the AgentAccess docs: Northwind's Collections agent, with an unsaved Stripe edit ($250 → $300). */
export const AGENT_ACCESS_HEADLINE: AgentAccessText = ["Can move up to ", { mono: "$2,000" }, " a day. Asks before anything bigger."];

export const AGENT_ACCESS_META = "4 systems · set up by Maya Chen on 12 Nov 2026 · last change 02 Dec by Priya Shah";

/** Saved values, to tell which fields changed. */
export const AGENT_ACCESS_SAVED: Record<string, number | string | null> = {
  "stripe-refund": 250,
  "stripe-daily": 2000,
  "stripe-approver": "maya-priya",
  "stripe-dispute": "asks-over",
};

export const AGENT_ACCESS_SYSTEMS: AgentAccessSystem[] = [
  {
    id: "ledger",
    name: "Northwind Ledger",
    initials: "NL",
    account: "northwind-ltd",
    scope: "draft",
    summary: ["Drafts write-offs under ", { mono: "$50" }, " and credit memos. Posting asks Maya Chen."],
  },
  {
    id: "stripe",
    name: "Stripe",
    initials: "St",
    account: "northwind-billing",
    scope: "act",
    summary: ["Refunds up to ", { mono: "$250" }, " each and ", { mono: "$2,000" }, " a day."],
    rules: [
      [
        "It refunds up to",
        { kind: "currency", id: "stripe-refund", ariaLabel: "Most it refunds at once", value: 300, min: 0, changed: true },
        "each and",
        { kind: "currency", id: "stripe-daily", ariaLabel: "Most it refunds a day", value: 2000, min: 0 },
        "a day. Anything above that asks",
        {
          kind: "select",
          id: "stripe-approver",
          ariaLabel: "Who approves above the limit",
          value: "maya-priya",
          options: [
            { value: "maya-priya", label: "Maya or Priya" },
            { value: "maya", label: "Maya Chen" },
            { value: "billing", label: "the billing team" },
          ],
        },
        "first.",
      ],
      [
        "On a disputed invoice it",
        {
          kind: "select",
          id: "stripe-dispute",
          ariaLabel: "What it does on a disputed invoice",
          value: "always-asks",
          changed: true,
          options: [
            { value: "always-asks", label: "always asks" },
            { value: "asks-over", label: "asks over the limit" },
            { value: "never", label: "never refunds" },
          ],
        },
        "first.",
      ],
    ],
    usage: { value: 9, label: [{ mono: "$180" }, " of ", { mono: "$2,000" }, " today · limit set by Priya Shah, 02 Dec"], meterLabel: "Stripe daily refund limit used" },
  },
  {
    id: "hubspot",
    name: "HubSpot",
    initials: "Hs",
    account: "northwind.hubspot.com",
    scope: "read",
    summary: "Reads contacts and call notes. Changes nothing.",
  },
  {
    id: "gmail",
    name: "Gmail",
    initials: "Gm",
    account: "billing@northwind.co",
    scope: "draft",
    summary: ["Drafts up to ", { mono: "40" }, " reminders a day. Sending asks the billing team."],
  },
];

export const AGENT_ACCESS_ACTIVITY: AgentAccessActivity[] = [
  { id: "e1", state: "blocked", time: "today 08:57", text: ["A ", { mono: "$640.00" }, " refund on INV-2026-0117"], detail: "Stripe · over the $250 limit · sent to Maya Chen" },
  { id: "e2", state: "waiting", time: "today 09:30", text: "2 reminders drafted, not sent", detail: "Gmail · Acme Co, Lumen Labs" },
  { id: "e3", time: "09:40", text: "Drafted JE-3318, write-off $42.10" },
  { id: "e4", time: "09:12", text: "Refunded $180.00 on INV-2026-0098" },
  { id: "e5", time: "08:55", text: "Read Acme Co's call notes" },
  { id: "e6", time: "Mon", text: "Refunded $95.00 on INV-2026-0084" },
];

/** Arrives on Replay: a new blocked refund rises in at the top. */
export const AGENT_ACCESS_NEW_ACTIVITY: AgentAccessActivity = {
  id: "e0",
  state: "blocked",
  time: "today 10:02",
  text: ["A ", { mono: "$410.00" }, " refund on INV-2026-0121"],
  detail: "Stripe · over the $300 limit · sent to Priya Shah",
};

export const AGENT_ACCESS_HISTORY: AgentAccessHistoryItem[] = [
  { id: "h1", text: "Refund limit $100 → $250", who: "Priya Shah", detail: "Stripe", date: "02 Dec" },
  { id: "h2", text: "Connected HubSpot, read only", who: "Maya Chen", date: "18 Nov" },
  { id: "h3", text: "Granted Ledger, Stripe and Gmail", who: "Maya Chen", detail: "agent set up", date: "12 Nov" },
];
