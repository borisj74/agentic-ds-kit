import { BellRing, ChartLine, HandCoins, Inbox, LifeBuoy, Percent, Repeat, Undo2 } from "lucide-react";
import type {
  NotificationsInboxAgent,
  NotificationsInboxNotification,
  NotificationsInboxPerson,
  NotificationsInboxUser,
  NotificationsInboxWorkspace,
} from "./NotificationsInboxScreen.types";

/* The same Northwind agents and people as the Agents list and Customer detail samples. */
const DUNNING: NotificationsInboxAgent = { id: "dunning", name: "Dunning", icon: BellRing };
const COLLECTIONS: NotificationsInboxAgent = { id: "collections", name: "Collections", icon: HandCoins };
const REFUNDS: NotificationsInboxAgent = { id: "refunds", name: "Refunds", icon: Undo2 };
const SUBSCRIPTIONS: NotificationsInboxAgent = { id: "subscriptions", name: "Subscriptions", icon: Repeat };
const INTAKE: NotificationsInboxAgent = { id: "invoice-intake", name: "Invoice intake", icon: Inbox };
const REPORTS: NotificationsInboxAgent = { id: "revenue-reports", name: "Revenue reports", icon: ChartLine };
const TAX: NotificationsInboxAgent = { id: "tax", name: "Tax", icon: Percent };
const TRIAGE: NotificationsInboxAgent = { id: "support-triage", name: "Support triage", icon: LifeBuoy };

const DANA: NotificationsInboxPerson = { id: "dana", name: "Dana Whit", tone: "info" };
const LEE: NotificationsInboxPerson = { id: "lee", name: "Lee Park", tone: "info" };
const ALEX: NotificationsInboxPerson = { id: "alex", name: "Alex Morgan", tone: "success" };

/** The person reading the inbox: the thread's own comments and replies are theirs. */
export const SAMPLE_INBOX_ME = ALEX;

/** Northwind's inbox, newest first: 18 notifications, 12 unread, 3 that need you. */
export const SAMPLE_NOTIFICATIONS: NotificationsInboxNotification[] = [
  {
    id: "n-final-notice",
    kind: "approval",
    title: "Collections wants to send a final notice",
    preview: "Acme Logistics · INV-1048 is 6 days late, $4,600.00",
    day: "today",
    time: "9:42 AM",
    needsYou: true,
    billing: true,
    agent: COLLECTIONS,
    body: "Two reminders went out with no reply. Collections asks before it sends a final notice, because the notice names a late fee.",
    approval: {
      title: "Send a final notice to Acme Logistics?",
      description: "The email goes to Priya Shah, the billing contact, and adds a 1.5% late fee to INV-1048.",
      risk: "medium",
      facts: [
        { label: "Will do", value: "Email the final notice and add a $69.00 late fee" },
        { label: "Why medium", value: "A late fee is money the customer sees; you can void it later" },
      ],
      action: {
        kind: "command",
        command: "collections.send_notice --invoice INV-1048 --template final --late-fee 1.5%",
        target: "Acme Logistics",
      },
      status: "pending",
    },
    related: {
      title: "Also about Acme Logistics",
      items: [
        { id: "n-dana-mention", title: "Dana Whit asked to hold the late fee until Priya replies", detail: "Mention on INV-1048 · 08:03 · Approving adds the fee she asked to hold" },
        { id: "n-payment-failed", title: "Card declined on INV-1049, $4,600.00", detail: "Payment failed · 08:12 · Acme now owes $9,200.00 across 2 invoices" },
      ],
    },
  },
  {
    id: "n-intake-failed",
    kind: "failed-run",
    title: "Invoice intake failed on 3 vendor bills",
    preview: "Stopped at Match vendor: no vendor named Brightline Freight",
    day: "today",
    time: "9:15 AM",
    needsYou: true,
    agent: INTAKE,
    body: "The other 37 bills in this morning's batch were drafted. These 3 wait until the vendor exists or you map it by hand.",
    run: { runId: "run-ii-512", step: "Match vendor", error: "No vendor named Brightline Freight. 3 bills from it are on hold." },
  },
  {
    id: "n-refunds-plan",
    kind: "plan",
    title: "Refunds has a plan ready for review",
    preview: "Refund 4 duplicate charges for Acme Logistics, $1,180.00 in all",
    day: "today",
    time: "8:50 AM",
    needsYou: true,
    billing: true,
    agent: REFUNDS,
    plan: {
      planId: "plan-rf-88",
      summary: "Refund 4 duplicate card charges from Nov 18 to Acme Logistics, then email the receipt to the billing contact.",
      steps: 5,
      risk: "medium",
    },
  },
  {
    id: "n-payment-failed",
    kind: "payment",
    title: "Payment failed for Acme Logistics",
    preview: "INV-1049 · $4,600.00 · Card declined",
    day: "today",
    time: "8:12 AM",
    billing: true,
    agent: DUNNING,
    body: "Dunning retries on Dec 2 and emails the billing contact today.",
    payment: {
      customerId: "acme-logistics",
      customer: "Acme Logistics",
      invoice: "INV-1049",
      amount: 4600,
      reason: "Card declined (insufficient funds)",
    },
  },
  {
    id: "n-dana-mention",
    kind: "mention",
    title: "Dana Whit mentioned you on INV-1048",
    preview: "@Alex Morgan can we hold the late fee until Priya replies?",
    day: "today",
    time: "8:03 AM",
    actor: DANA,
    thread: [
      { id: "c-1", author: DANA, body: "Acme says the payment is on its way. Their AP team switched banks.", when: "7:58 AM" },
      { id: "c-2", author: DANA, body: "@Alex Morgan can we hold the late fee until Priya replies?", when: "8:03 AM" },
    ],
  },
  {
    id: "n-dunning-sent",
    kind: "system",
    title: "Dunning sent 14 reminders",
    preview: "All delivered; 2 customers paid within the hour",
    day: "today",
    time: "7:30 AM",
    agent: DUNNING,
    body: "14 reminder emails went out for invoices 1 to 10 days late. 2 customers have paid since, $3,240.00 in all.",
  },
  {
    id: "n-lee-mention",
    kind: "mention",
    title: "Lee Park mentioned you in the Q4 revenue report",
    preview: "@Alex Morgan does the forecast include the Acme renewal?",
    day: "yesterday",
    time: "4:18 PM",
    actor: LEE,
    thread: [{ id: "c-3", author: LEE, body: "@Alex Morgan does the forecast include the Acme renewal?", when: "4:18 PM" }],
  },
  {
    id: "n-renewals",
    kind: "system",
    title: "Subscriptions renewed 6 plans",
    preview: "$18,400.00 in renewals, no failures",
    day: "yesterday",
    time: "11:00 AM",
    agent: SUBSCRIPTIONS,
  },
  {
    id: "n-report-ready",
    kind: "system",
    title: "November revenue report is ready",
    preview: "MRR up 4.2% on October",
    day: "yesterday",
    time: "9:05 AM",
    agent: REPORTS,
  },
  {
    id: "n-tax-rates",
    kind: "system",
    title: "Tax updated rates for 2 states",
    preview: "Colorado and Washington, from Jan 1",
    day: "yesterday",
    time: "8:40 AM",
    agent: TAX,
  },
  {
    id: "n-triage",
    kind: "system",
    title: "Support triage routed 9 tickets",
    preview: "3 to Billing, 6 to Support",
    day: "yesterday",
    time: "8:15 AM",
    agent: TRIAGE,
  },
  {
    id: "n-reminder-approved",
    kind: "approval",
    title: "You approved a reminder to Kestrel Health",
    preview: "Collections sent it at 7:55 AM",
    day: "yesterday",
    time: "7:50 AM",
    read: true,
    billing: true,
    agent: COLLECTIONS,
    approval: {
      title: "Send a second reminder to Kestrel Health?",
      risk: "low",
      action: { kind: "command", command: "collections.send_notice --invoice INV-0981 --template second", target: "Kestrel Health" },
      status: "approved",
    },
  },
  {
    id: "n-stripe-key",
    kind: "system",
    title: "Your Stripe key rotates in 7 days",
    preview: "Update it in Settings before Dec 7 so payments keep working",
    day: "earlier",
    time: "Nov 28",
  },
  {
    id: "n-dunning-failed",
    kind: "failed-run",
    title: "Dunning run failed and retried",
    preview: "The email service timed out; the retry went through",
    day: "earlier",
    time: "Nov 27",
    read: true,
    agent: DUNNING,
    run: { runId: "run-dn-314", step: "Send reminders", error: "The email service timed out after 30 seconds. The retry 5 minutes later sent every reminder." },
  },
  {
    id: "n-sam-joined",
    kind: "system",
    title: "Sam Okafor joined Northwind",
    preview: "Billing ops, invited by Dana Whit",
    day: "earlier",
    time: "Nov 26",
    read: true,
  },
  {
    id: "n-refunds-approved",
    kind: "plan",
    title: "Refunds plan approved and done",
    preview: "2 refunds to Harbor & Co, $240.00",
    day: "earlier",
    time: "Nov 25",
    read: true,
    agent: REFUNDS,
    plan: { planId: "plan-rf-81", summary: "Refund 2 seats Harbor & Co removed mid-cycle.", steps: 3, risk: "low" },
  },
  {
    id: "n-intake-done",
    kind: "system",
    title: "Invoice intake drafted 40 bills",
    preview: "All matched to vendors",
    day: "earlier",
    time: "Nov 24",
    read: true,
    agent: INTAKE,
  },
  {
    id: "n-digest",
    kind: "system",
    title: "Your weekly digest",
    preview: "126 runs, 98% succeeded, $412.00 in agent cost",
    day: "earlier",
    time: "Nov 23",
    read: true,
  },
];

export const SAMPLE_INBOX_WORKSPACE: NotificationsInboxWorkspace = { name: "Northwind" };
export const SAMPLE_INBOX_USER: NotificationsInboxUser = { name: "Alex Morgan", email: "alex@northwind.example" };
