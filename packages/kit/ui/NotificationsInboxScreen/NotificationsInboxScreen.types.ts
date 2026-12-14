import type { Ref } from "react";
import type { ApprovalCardAction, ApprovalCardFact, ApprovalCardRisk, ApprovalCardStatus } from "../ApprovalCard/ApprovalCard.types";
import type { AvatarTone } from "../Avatar/Avatar.types";
import type { KitIcon } from "../Button/lucideName";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** What a notification is about. It picks the row icon, the kind Badge and the detail. */
export type NotificationsInboxKind = "approval" | "failed-run" | "plan" | "mention" | "payment" | "system";

/** The filter tabs, in order. */
export type NotificationsInboxFilter = "all" | "needs-you" | "mentions" | "agents" | "billing";

/** The day group a row sits under. */
export type NotificationsInboxDay = "today" | "yesterday" | "earlier";

/** The agent a notification comes from. */
export interface NotificationsInboxAgent {
  id: string;
  name: string;
  /** Lucide icon for the agent. Bot when omitted. */
  icon?: KitIcon;
}

/** A person: who mentioned you, or who wrote a comment in the thread. tone is the Avatar fallback tint. */
export interface NotificationsInboxPerson {
  id: string;
  name: string;
  src?: string;
  tone?: AvatarTone;
}

/** An approval the agent waits on. Rendered as a kit ApprovalCard. */
export interface NotificationsInboxApproval {
  /** The question, like "Send a final notice to Acme Logistics?". */
  title: string;
  description?: string;
  risk?: ApprovalCardRisk;
  /** Exactly what will run: a command or a diff. */
  action: ApprovalCardAction;
  facts?: ApprovalCardFact[];
  /** pending until you Approve or Deny. */
  status?: ApprovalCardStatus;
}

/** A failed run: where it stopped and why. Open run goes to Run / Handoffs. */
export interface NotificationsInboxRun {
  runId: string;
  /** The step it stopped on, like "Match vendor". */
  step?: string;
  /** What went wrong, in words. */
  error: string;
}

/** A plan waiting for review. Review plan goes to Plan review. */
export interface NotificationsInboxPlan {
  planId: string;
  summary: string;
  steps: number;
  risk?: ApprovalCardRisk;
}

/** A failed payment. Open the customer goes to Customer detail. */
export interface NotificationsInboxPayment {
  customerId: string;
  customer: string;
  /** Like "INV-1048". */
  invoice: string;
  /** In US dollars. */
  amount: number;
  /** Why it failed, like "Card declined (insufficient funds)". */
  reason: string;
}

/** One other notification about the same customer or thing, shown under the open one. */
export interface NotificationsInboxRelatedItem {
  /** The id of a notification in notifications; the row opens it. */
  id: string;
  /** One line, like "Dana Whit asked to hold the late fee until Priya replies". */
  title: string;
  /** One muted line under it, like "Mention on INV-1048 · 08:03 · Approving adds the fee she asked to hold". */
  detail: string;
}

/** Other notifications about the same thing, under the open one. */
export interface NotificationsInboxRelated {
  /** The heading as shown, like "Also about Acme Logistics". */
  title: string;
  items: NotificationsInboxRelatedItem[];
}

/** One comment in a mention's thread. */
export interface NotificationsInboxComment {
  id: string;
  author: NotificationsInboxPerson;
  body: string;
  /** Shown as given, like "08:03". */
  when: string;
  /** The comment this one replies to. */
  parentId?: string;
}

export interface NotificationsInboxNotification {
  id: string;
  kind: NotificationsInboxKind;
  /** One line, like "Collections wants to send a final notice". */
  title: string;
  /** One line under the title in the list. */
  preview: string;
  day: NotificationsInboxDay;
  /** Shown as given, like "09:42" or "Nov 24". */
  time: string;
  read?: boolean;
  /** Waits on you (an approval, a failed run, a plan, a failed payment): grouped and counted in Needs you. An approval stops needing you once you decide. */
  needsYou?: boolean;
  /** About money or customers: counted in Billing. */
  billing?: boolean;
  /** The agent it comes from: counted in Agents, and Mute this agent shows. */
  agent?: NotificationsInboxAgent;
  /** Who mentioned you; the row shows their Avatar. */
  actor?: NotificationsInboxPerson;
  /** More words for the detail. */
  body?: string;
  approval?: NotificationsInboxApproval;
  run?: NotificationsInboxRun;
  plan?: NotificationsInboxPlan;
  payment?: NotificationsInboxPayment;
  /** A mention's thread, oldest first. The detail shows it with a reply box. */
  thread?: NotificationsInboxComment[];
  /** Other notifications about the same thing, listed under the detail; a row opens that notification. */
  related?: NotificationsInboxRelated;
}

/** A row, detail or header action. id names the notification (none for mark-all-read); value is the reply text. */
export type NotificationsInboxAction =
  | "mark-read"
  | "mark-unread"
  | "mark-all-read"
  | "snooze"
  | "mute-agent"
  | "archive"
  | "approve"
  | "deny"
  | "reply";

/** App nav rows, then the pages a notification links to. */
export type NotificationsInboxDestination =
  | "overview"
  | "inbox"
  | "agents"
  | "runs"
  | "customers"
  | "settings"
  | "run"
  | "plan"
  | "customer"
  | "agent";

/** What a link is about. section is "notifications" from the header settings button. */
export interface NotificationsInboxNavigateDetail {
  agentId?: string;
  runId?: string;
  planId?: string;
  customerId?: string;
  section?: "notifications";
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type NotificationsInboxWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type NotificationsInboxUser = SettingsPreferencesUser;

export interface NotificationsInboxScreenProps {
  /** Newest first. Northwind's sample inbox when omitted. */
  notifications?: NotificationsInboxNotification[];
  /** The open notification. Left out, the screen keeps it, and the first Needs you row (else the newest shown) opens on arrival. null closes it. */
  selectedId?: string | null;
  /** (id) => void. A row, a related row, or null when the open row closes. */
  onSelect?: (id: string | null) => void;
  /** The filter tab. Left out, the screen keeps it (All first). */
  filter?: NotificationsInboxFilter;
  onFilterChange?: (filter: NotificationsInboxFilter) => void;
  /** (action, id?, value?) => void. */
  onAction?: (action: NotificationsInboxAction, id?: string, value?: string) => void;
  /** (destination, detail?) => void. */
  onNavigate?: (destination: NotificationsInboxDestination, detail?: NotificationsInboxNavigateDetail) => void;
  workspace?: NotificationsInboxWorkspace;
  user?: NotificationsInboxUser;
  /** The title stays; the list and the detail are Skeletons. */
  loading?: boolean;
  /** All caught up, whatever notifications holds. */
  empty?: boolean;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
