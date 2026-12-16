import { BellRing, HandCoins, Undo2 } from "lucide-react";
import type {
  CustomerDetailActivity,
  CustomerDetailAgent,
  CustomerDetailCustomer,
  CustomerDetailInvoice,
  CustomerDetailPerson,
  CustomerDetailSubscription,
  CustomerDetailUser,
  CustomerDetailWorkspace,
} from "./CustomerDetailScreen.types";

/* Northwind's people, the same as the Agents list sample. */
const DANA: CustomerDetailPerson = { name: "Dana Whit", email: "dana@northwind.example", tone: "info" };
const SAM: CustomerDetailPerson = { name: "Sam Okafor", email: "sam@northwind.example", tone: "neutral" };

/* Fixed dates, so sorting is the same on the server and in the browser. */
const day = (month: number, date: number) => Date.UTC(2026, month - 1, date);

/** Acme Logistics, a Northwind customer in good standing with one invoice a few days late: the Default sample. */
export const SAMPLE_CUSTOMER: CustomerDetailCustomer = {
  id: "acme-logistics",
  name: "Acme Logistics",
  initials: "AL",
  tone: "accent",
  plan: "Scale",
  status: "active",
  since: "Mar 2022",
  tenure: "4 years, 9 months",
  mrr: 4600,
  mrrChange: 4.5,
  balanceDue: 9200,
  lifetimeValue: 186400,
  health: 72,
  owner: DANA,
  tags: ["Enterprise", "Logistics", "Net 30", "EU"],
  nextRenewal: { date: "Jan 14, 2027", amount: 48000, daysLeft: 37 },
  contacts: [
    { id: "priya", name: "Priya Shah", role: "Finance lead", email: "priya@acme-logistics.example", tone: "success", billing: true },
    { id: "jun", name: "Jun Ito", role: "Accounts payable", email: "jun@acme-logistics.example", tone: "neutral" },
    { id: "marco", name: "Marco Diaz", role: "Head of operations", email: "marco@acme-logistics.example", phone: "+31 10 555 0142", tone: "neutral" },
  ],
  billing: {
    address: "Weena 70, Rotterdam, Netherlands",
    paymentMethod: "Visa ending 4242",
    terms: "Net 30",
    currency: "USD",
    taxId: "NL854122917B01",
  },
  notes: [
    { id: "n2", author: DANA, body: "Asked to move invoices to the 1st of the month from January. Sam OK'd it.", when: "Nov 19" },
    { id: "n1", author: SAM, body: "Renewal call booked for Dec 2. They want 10 more seats on Scale.", when: "Nov 12" },
  ],
};

export const SAMPLE_INVOICES: CustomerDetailInvoice[] = [
  { id: "inv-1050", number: "INV-1050", date: "Nov 20, 2026", at: day(11, 20), amount: 380, status: "draft", due: "Dec 20, 2026", dueAt: day(12, 20) },
  { id: "inv-1049", number: "INV-1049", date: "Nov 15, 2026", at: day(11, 15), amount: 4600, status: "open", due: "Dec 15, 2026", dueAt: day(12, 15) },
  { id: "inv-1048", number: "INV-1048", date: "Oct 15, 2026", at: day(10, 15), amount: 4600, status: "overdue", due: "Nov 14, 2026", dueAt: day(11, 14), late: "6 days late",
    cause: "The Visa ending 4242 expired, so the Nov 17 charge failed. Dunning is chasing it; a new card from Priya Shah settles it.",
    next: { title: "retry 2 of 4 on the same card", when: "Nov 21", actor: "Dunning" } },
  { id: "inv-1046", number: "INV-1046", date: "Sep 15, 2026", at: day(9, 15), amount: 4600, status: "paid", due: "Oct 15, 2026", dueAt: day(10, 15) },
  { id: "inv-1045", number: "INV-1045", date: "Aug 15, 2026", at: day(8, 15), amount: 4600, status: "paid", due: "Sep 14, 2026", dueAt: day(9, 14) },
  { id: "inv-1043", number: "INV-1043", date: "Jul 15, 2026", at: day(7, 15), amount: 4400, status: "paid", due: "Aug 14, 2026", dueAt: day(8, 14) },
  { id: "inv-1042", number: "INV-1042", date: "Jun 15, 2026", at: day(6, 15), amount: 4400, status: "paid", due: "Jul 15, 2026", dueAt: day(7, 15) },
  { id: "inv-1041", number: "INV-1041", date: "Jun 2, 2026", at: day(6, 2), amount: 1200, status: "void", due: "Jul 2, 2026", dueAt: day(7, 2) },
];

export const SAMPLE_SUBSCRIPTIONS: CustomerDetailSubscription[] = [
  { id: "scale", plan: "Scale", seats: 40, price: 48000, interval: "year", renews: "Jan 14, 2027", status: "active" },
  { id: "analytics", plan: "Analytics add-on", seats: 10, price: 600, interval: "month", renews: "Dec 14, 2026", status: "active" },
  { id: "support", plan: "Priority support", seats: 1, price: 200, interval: "month", renews: "Dec 4, 2026", status: "trialing" },
];

export const SAMPLE_ACTIVITY: CustomerDetailActivity[] = [
  { id: "a8", invoiceId: "inv-1048", type: "agent", title: "Sent a payment reminder for INV-1048", detail: "Reminder 1 of 3, to Priya Shah", actor: "Dunning", day: "Today", when: "09:12" },
  { id: "a7", type: "invoice", title: "Drafted INV-1050 for usage overage", detail: "$380.00 · 1,900 extra API calls", actor: "Dana Whit", day: "Today", when: "08:30" },
  { id: "a6", type: "email", title: "Emailed the October statement", detail: "To Priya Shah and Jun Ito", actor: "Dana Whit", day: "Yesterday", when: "16:05" },
  { id: "a5", type: "note", title: "Added a note", detail: "Move invoices to the 1st of the month from January", actor: "Dana Whit", day: "Yesterday", when: "11:20" },
  { id: "a4", invoiceId: "inv-1048", type: "agent", title: "Retried the payment for INV-1048", detail: "Retry 1 of 4 failed · next try Nov 21", actor: "Dunning", day: "Nov 17", when: "14:05" },
  { id: "a3", invoiceId: "inv-1048", type: "payment-failed", title: "Payment for INV-1048 failed", detail: "$4,600.00 · Visa ending 4242 · card expired", day: "Nov 17", when: "14:00" },
  { id: "a2", type: "invoice", title: "Sent INV-1049", detail: "$4,600.00 · due Dec 15", actor: "Billing", day: "Nov 15", when: "09:00" },
  { id: "a1", type: "payment", title: "Paid INV-1046", detail: "$4,600.00 by bank transfer", day: "Oct 16", when: "10:42" },
];

export const SAMPLE_CUSTOMER_AGENTS: CustomerDetailAgent[] = [
  { id: "dunning", name: "Dunning", icon: BellRing, status: "active", lastAction: { text: "Sent reminder 1 of 3 for INV-1048", when: "Today, 09:12", runId: "run-2207" } },
  { id: "collections", name: "Collections", icon: HandCoins, status: "active", lastAction: { text: "Set a call for Nov 24 if INV-1048 is still open", when: "Yesterday", runId: "run-2188" } },
  { id: "refunds", name: "Refunds", icon: Undo2, status: "paused", lastAction: { text: "No refund asked since Aug 2", when: "Aug 2" } },
];

/** Past due: INV-1046 is late too, so two invoices are overdue and health drops. */
export const SAMPLE_CUSTOMER_PAST_DUE: CustomerDetailCustomer = {
  ...SAMPLE_CUSTOMER,
  status: "past-due",
  mrrChange: 0,
  balanceDue: 13800,
  health: 48,
};

export const SAMPLE_INVOICES_PAST_DUE: CustomerDetailInvoice[] = SAMPLE_INVOICES.map((invoice) =>
  invoice.id === "inv-1046" ? { ...invoice, status: "overdue", late: "36 days late" } : invoice,
);

export const SAMPLE_CUSTOMER_WORKSPACE: CustomerDetailWorkspace = { name: "Northwind" };
export const SAMPLE_CUSTOMER_USER: CustomerDetailUser = { name: "Alex Morgan", email: "alex@northwind.example" };
