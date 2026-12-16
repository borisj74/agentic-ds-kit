import type { Ref } from "react";
import type { AgentsListStatus } from "../AgentsListScreen/AgentsListScreen.types";
import type { AvatarTone } from "../Avatar/Avatar.types";
import type { KitIcon } from "../Button/lucideName";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** Where the account stands. Past due owes money that is late; Churn risk may leave. */
export type CustomerDetailStatus = "active" | "past-due" | "churn-risk";

/** The page's tabs, in order. */
export type CustomerDetailTab = "overview" | "invoices" | "subscriptions" | "activity" | "agents";

/** Where an invoice stands. Overdue is open and past its due date. */
export type CustomerDetailInvoiceStatus = "paid" | "open" | "overdue" | "draft" | "void";

/** Where a subscription stands. */
export type CustomerDetailSubscriptionStatus = "active" | "trialing" | "past-due" | "canceled";

/** What an activity row is about; it picks the row's icon. */
export type CustomerDetailActivityType = "payment" | "payment-failed" | "email" | "agent" | "invoice" | "note";

/** A person: the account owner, a note's author or a contact. tone is the Avatar fallback tint. */
export interface CustomerDetailPerson {
  name: string;
  email?: string;
  src?: string;
  tone?: AvatarTone;
}

export interface CustomerDetailContact extends CustomerDetailPerson {
  id: string;
  /** Their job at the customer, like "Finance lead". */
  role: string;
  phone?: string;
  /** Gets the invoices and reminders. Marked Billing in the list; the past-due Alert emails them. */
  billing?: boolean;
}

export interface CustomerDetailNote {
  id: string;
  author: CustomerDetailPerson;
  body: string;
  /** Shown as given, like "Nov 12". */
  when: string;
}

export interface CustomerDetailCustomer {
  id: string;
  name: string;
  /** Avatar initials. Picked from the name when omitted. */
  initials?: string;
  src?: string;
  /** Avatar fallback tint. */
  tone?: AvatarTone;
  /** The plan name, shown as a neutral Badge, like "Scale". */
  plan: string;
  status: CustomerDetailStatus;
  /** Shown as given after "Customer since", like "Mar 2022". */
  since: string;
  /** How long they have been a customer, shown as given in the Lifetime value hint, like "4 years, 9 months". */
  tenure?: string;
  /** Monthly recurring revenue in US dollars. */
  mrr: number;
  /** Change in MRR against last month, in percent, like 4.2 or -3. */
  mrrChange?: number;
  /** What the customer owes now, in US dollars. */
  balanceDue: number;
  /** Everything they have paid, in US dollars. */
  lifetimeValue: number;
  /** 0 to 100. 70 and up is Good, 40 to 69 Fair, under 40 At risk. */
  health: number;
  owner: CustomerDetailPerson;
  tags?: string[];
  /** The next renewal: date shown as given, amount in US dollars, daysLeft shown as "In 37 days". */
  nextRenewal?: { date: string; amount: number; daysLeft?: number };
  contacts?: CustomerDetailContact[];
  /** Billing details, each shown as given. */
  billing?: { address?: string; paymentMethod?: string; terms?: string; currency?: string; taxId?: string };
  notes?: CustomerDetailNote[];
}

export interface CustomerDetailInvoice {
  id: string;
  /** Like "INV-1048". */
  number: string;
  /** Issue date, shown as given. */
  date: string;
  /** Issue date in epoch ms, for sorting. */
  at: number;
  /** In US dollars. */
  amount: number;
  status: CustomerDetailInvoiceStatus;
  /** Due date, shown as given. */
  due: string;
  /** Due date in epoch ms, for sorting. */
  dueAt: number;
  /** How late an overdue invoice is, shown as given, like "21 days late". */
  late?: string;
  /** Why it is late, one line shown as given in the Overview story, like "The Visa ending 4242 expired, so the Nov 17 charge failed." */
  cause?: string;
  /** What happens next on it, the last step in the Overview story. title follows "Next:", like "retry 2 of 4 on the same card". */
  next?: { title: string; when: string; actor?: string };
}

export interface CustomerDetailSubscription {
  id: string;
  /** Like "Scale" or "Analytics add-on". */
  plan: string;
  seats: number;
  /** Per interval, in US dollars. */
  price: number;
  interval: "month" | "year";
  /** Renewal date (or trial or term end), shown as given. */
  renews: string;
  status: CustomerDetailSubscriptionStatus;
}

export interface CustomerDetailActivity {
  id: string;
  type: CustomerDetailActivityType;
  /** One line, like "Paid INV-1044". */
  title: string;
  /** More about it, like "$4,600.00 by Visa ending 4242". */
  detail?: string;
  /** Who did it, like "Dunning" or "Dana Whit". */
  actor?: string;
  /** The day group the row sits under, shown as given, like "Today" or "Nov 17". Rows keep their order. */
  day: string;
  /** Time of day or a relative time, shown as given. */
  when: string;
  /** The invoice this row is about. Rows on the oldest overdue invoice tell its story on Overview. */
  invoiceId?: string;
}

export interface CustomerDetailAgent {
  id: string;
  name: string;
  /** Lucide icon for the agent. Bot when omitted. */
  icon?: KitIcon;
  /** Same words as the Agents list: Active, Needs attention, Paused, Draft. */
  status: AgentsListStatus;
  /** What it last did for this customer. runId links to Run / Handoffs. */
  lastAction?: { text: string; when: string; runId?: string };
}

/** A header, row or rail action. Delete fires after the confirm; id names the invoice, contact or agent it is about. */
export type CustomerDetailAction =
  | "email"
  | "run-agent"
  | "pause-billing"
  | "resume-billing"
  | "export"
  | "delete"
  | "view-invoice"
  | "download-invoice"
  | "send-reminder"
  | "void-invoice"
  | "email-contact"
  | "add-note"
  | "create-invoice"
  | "send-statement"
  | "log-call";

/** App nav rows, the breadcrumb's Customers, then the pages the Agents tab links to. */
export type CustomerDetailDestination = "overview" | "customers" | "invoices" | "subscriptions" | "agents" | "run" | "agent";

/** Which agent or run a link is about. */
export interface CustomerDetailNavigateDetail {
  agentId?: string;
  runId?: string;
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type CustomerDetailWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type CustomerDetailUser = SettingsPreferencesUser;

export interface CustomerDetailScreenProps {
  /** The customer. Northwind's customer Acme Logistics when omitted; null shows Not found. */
  customer?: CustomerDetailCustomer | null;
  /** Newest first. Sample invoices when omitted. */
  invoices?: CustomerDetailInvoice[];
  subscriptions?: CustomerDetailSubscription[];
  /** Newest first, with a day group on each row. */
  activity?: CustomerDetailActivity[];
  /** The agents that work on this customer. */
  agents?: CustomerDetailAgent[];
  /** The open tab. Left out, the screen keeps it (Overview first). */
  tab?: CustomerDetailTab;
  /** (tab) => void */
  onTabChange?: (tab: CustomerDetailTab) => void;
  /** (action, id?) => void. Header, rail and row actions. */
  onAction?: (action: CustomerDetailAction, id?: string) => void;
  /** (destination, detail?) => void. App nav, the breadcrumb, and the Agents tab links. */
  onNavigate?: (destination: CustomerDetailDestination, detail?: CustomerDetailNavigateDetail) => void;
  workspace?: CustomerDetailWorkspace;
  user?: CustomerDetailUser;
  /** The breadcrumb stays; the summary, the tab and the rail are Skeletons. */
  loading?: boolean;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
