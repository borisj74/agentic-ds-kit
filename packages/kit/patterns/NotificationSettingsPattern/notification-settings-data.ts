/** Demo data for NotificationSettingsPattern. Every value is an example (Northwind Studio); replace it with your app's data. */
import {
  AtSign,
  Banknote,
  CheckCheck,
  CircleHelp,
  CircleX,
  CreditCard,
  Eye,
  ListChecks,
  Megaphone,
  Send,
  type LucideIcon,
} from "lucide-react";

export type Channel = "inApp" | "email" | "slack";
export type KindTone = "neutral" | "warning" | "danger";
export type KindGroup = "needs-you" | "updates";

export interface NotificationKind {
  id: string;
  group: KindGroup;
  label: string;
  /** A real example of this kind, so the row says what you'd get. */
  example: string;
  icon: LucideIcon;
  /** The icon's tone. Status is in the label too, never colour alone. */
  tone: KindTone;
}

export type ChannelPrefs = Record<string, Record<Channel, boolean>>;

export const CHANNELS: { key: Channel; header: string; phrase: string }[] = [
  { key: "inApp", header: "In app", phrase: "in app" },
  { key: "email", header: "Email", phrase: "by email" },
  { key: "slack", header: "Slack", phrase: "in Slack" },
];

export const PAGE_COPY = {
  title: "Notifications",
  scope: "Personal setting · only changes it for you",
};

export const SLACK_PAUSED = {
  title: "Slack is paused",
  body: "Access ran out on 2 Dec. Your Slack choices are kept for when it's back.",
  action: "Reconnect",
};

export const GROUPS: Record<KindGroup, { title: string; description: string }> = {
  "needs-you": {
    title: "Needs you",
    description: "An agent is waiting on you or something broke. These are sent right away, never bundled.",
  },
  updates: {
    title: "Updates",
    description: "Good to know, nothing to do. By email these wait for your digest instead of arriving one by one.",
  },
};

export const KINDS: NotificationKind[] = [
  {
    id: "approval",
    group: "needs-you",
    label: "Agent needs approval",
    example: "Collections wants to send a final notice",
    icon: CircleHelp,
    tone: "warning",
  },
  {
    id: "plan",
    group: "needs-you",
    label: "Plan ready for review",
    example: "Refunds has a plan for 4 duplicate charges",
    icon: ListChecks,
    tone: "neutral",
  },
  {
    id: "run-failed",
    group: "needs-you",
    label: "Run failed",
    example: "Invoice intake stopped at Match vendor",
    icon: CircleX,
    tone: "danger",
  },
  {
    id: "payment-failed",
    group: "needs-you",
    label: "Payment failed",
    example: "INV-1049 · $4,600.00 · card declined",
    icon: CreditCard,
    tone: "danger",
  },
  {
    id: "mentions",
    group: "needs-you",
    label: "Mentions",
    example: "Dana Whit mentioned you on INV-1048",
    icon: AtSign,
    tone: "neutral",
  },
  {
    id: "invoice-sent",
    group: "updates",
    label: "Invoice sent",
    example: "INV-1052 sent to Acme Logistics",
    icon: Send,
    tone: "neutral",
  },
  {
    id: "payment-received",
    group: "updates",
    label: "Payment received",
    example: "$1,240.00 for INV-2026-0121",
    icon: Banknote,
    tone: "neutral",
  },
  {
    id: "run-finished",
    group: "updates",
    label: "Run finished",
    example: "Dunning sent 14 reminders, 2 customers paid",
    icon: CheckCheck,
    tone: "neutral",
  },
  {
    id: "invoice-viewed",
    group: "updates",
    label: "Invoice viewed",
    example: "Acme Ltd opened INV-2026-0118",
    icon: Eye,
    tone: "neutral",
  },
  {
    id: "product-news",
    group: "updates",
    label: "Product news",
    example: "New features, once a month",
    icon: Megaphone,
    tone: "neutral",
  },
];

const prefs = (inApp: boolean, email: boolean, slack: boolean) => ({
  inApp,
  email,
  slack,
});

/** What the server has. */
export const PREFS_SAVED: ChannelPrefs = {
  approval: prefs(true, true, true),
  plan: prefs(true, true, true),
  "run-failed": prefs(true, true, true),
  "payment-failed": prefs(true, true, false),
  mentions: prefs(true, true, false),
  "invoice-sent": prefs(true, true, false),
  "payment-received": prefs(true, true, false),
  "run-finished": prefs(true, false, false),
  "invoice-viewed": prefs(true, false, false),
  "product-news": prefs(false, true, false),
};

/** The demo opens dirty: Plan ready for review is off by email. */
export const PREFS_DRAFT: ChannelPrefs = {
  ...PREFS_SAVED,
  plan: prefs(true, false, true),
};

export const DIGEST = {
  title: "Email digest",
  description: "Updates you get by email arrive together, in one message.",
  label: "Send it",
};

export const DIGEST_OPTIONS = [
  { value: "daily-0800", label: "Daily at 08:00" },
  { value: "weekly-mon", label: "Weekly on Monday at 08:00" },
];

/** The hint under the digest Select: when the next one goes and about how big it is. */
export const DIGEST_HINTS: Record<string, string> = {
  "daily-0800": "Tomorrow: about 14 updates in one email",
  "weekly-mon": "Monday: about 70 updates in one email",
};

export interface QuietHours {
  on: boolean;
  from: string;
  to: string;
  days: string;
  letNeedsYouThrough: boolean;
}

export const QUIET = {
  title: "Quiet hours",
  description: "Hold notifications in the evening. They wait in your inbox until quiet hours end.",
  switchLabel: "On",
  wasOff: "Was off",
  timeZone: "Europe/London",
  throughLabel: "Let Needs you through",
  throughDescription: (to: string) => `Approvals and failures still reach you in the app and in Slack. Email waits until ${to}.`,
};

export const DAYS_OPTIONS = [
  { value: "every-day", label: "Every day" },
  { value: "weekdays", label: "Weekdays" },
  { value: "weekends", label: "Weekends" },
];

export const QUIET_SAVED: QuietHours = {
  on: false,
  from: "19:00",
  to: "08:00",
  days: "every-day",
  letNeedsYouThrough: true,
};

/** The demo opens dirty: quiet hours are turned on. */
export const QUIET_DRAFT: QuietHours = { ...QUIET_SAVED, on: true };
