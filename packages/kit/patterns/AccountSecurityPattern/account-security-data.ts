/** Demo data for AccountSecurityPattern. Every value is an example (Northwind Studio); replace it with your app's data. */
import { KeyRound, Monitor, Smartphone } from "lucide-react";
import type { KitIcon } from "../../ui/Button";
import type { BadgeTone } from "../../ui/Badge";

export const WORKSPACE_NAME = "Northwind Studio";
export const MEMBER_COUNT = 12;

/** Account: the signed-in person. SAVED is what the server has; the demo opens with the name edited. */
export const PROFILE = {
  initials: "PS",
  savedName: "Priya Shah",
  draftName: "Priya Shah-Okafor",
  email: "priya@northwind.example",
  emailHint: "A new address works once you open the link we send to it.",
};

export const ACCOUNT_COPY = {
  title: "Account",
  scope: "Personal setting · only changes it for you",
  profileLegend: "Profile",
  profileDescription: "How teammates and agents see you",
  /** The SaveBar's second line: what it saves, so nobody waits on it for a security action. */
  saveNote: "Profile only; security actions save on their own",
};

/** The checkup line over the protections: how many are on, and the next thing to do. */
export const PROTECTIONS = {
  on: 3,
  total: 4,
  next: "Make new recovery codes to finish. One device worth a look below.",
};

export const PASSWORD = { changed: "Changed 3 months ago" };

export const TWO_FACTOR = {
  added: "added 12 Mar",
  /** Pre-formatted from your app: how many recovery codes are left of how many. */
  codesLeft: "2 of 10 left",
  codes: ["H8RT-5LCA", "ZQ1M-7YBK"],
  codesHint: "Each works once if you lose your phone. New codes replace these two.",
  policy: `${WORKSPACE_NAME} requires two-factor. Turning it off signs you out at your next visit.`,
};

export type TwoFactorMethod = "app" | "key" | "sms";

export const METHODS: { value: TwoFactorMethod; label: string }[] = [
  { value: "app", label: "Authenticator app" },
  { value: "key", label: "Security key" },
  { value: "sms", label: "Text message" },
];

export const TURN_OFF = {
  title: "Turn off two-factor sign-in?",
  description: `Your password alone will open your account. ${WORKSPACE_NAME} requires two-factor, so you'll be asked to set it up again at your next sign-in.`,
  consequences: ["Your 2 recovery codes stop working", "Owners get an email that you turned it off"],
};

export interface AccountSession {
  id: string;
  primary: string;
  secondary: string;
  icon: KitIcon;
  /** This device can't sign itself out here. */
  current?: boolean;
  badge?: string;
  badgeTone?: BadgeTone;
}

export const SESSIONS: AccountSession[] = [
  { id: "this", primary: "Chrome on macOS", secondary: "London · active now", icon: Monitor, current: true, badge: "This device", badgeTone: "info" },
  { id: "iphone", primary: "Safari on iPhone", secondary: "London · 2 h ago", icon: Smartphone },
  { id: "windows", primary: "Firefox on Windows", secondary: "Leeds · 6 days ago", icon: Monitor, badge: "Unused 6 days", badgeTone: "warning" },
];

/** Security (workspace): who can change it, and how many have two-step. */
export const SECURITY_COPY = {
  title: "Security",
  scope: `Workspace setting · applies to all ${MEMBER_COUNT} members`,
  editors: "owners can change it",
  rulesLegend: "Sign-in rules",
  rulesDescription: `How people get into ${WORKSPACE_NAME}`,
};

export const TWO_STEP = {
  on: 10,
  total: MEMBER_COUNT,
  next: "Two-step is required. These 2 are asked at their next sign-in.",
};

export interface PendingMember {
  id: string;
  name: string;
  initials: string;
  detail: string;
  /** Already reminded today: a Badge in place of Remind. */
  reminded?: boolean;
}

export const NOT_SET_UP: PendingMember[] = [
  { id: "maya", name: "Maya Chen", initials: "MC", detail: "Admin · last signed in 3 days ago" },
  { id: "tom", name: "Tom Reyes", initials: "TR", detail: "Member · invited 2 Dec, not signed in yet", reminded: true },
];

export const SSO = {
  provider: "Single sign-on · Okta",
  short: "Okta SSO",
  domain: "northwind.okta.example",
  detail: "northwind.okta.example · certificate runs to 14 Mar 2027",
};

export const RULES = {
  requireSso: {
    label: "Require SSO",
    hint: "Everyone signs in through Okta. Owners can still use a password.",
    short: "Owners can still use a password",
    /** What saving it does, for the save row. */
    effect: "members sign out at their next visit",
  },
  twoStep: {
    label: "Two-step for all members",
    hint: "10 of 12 have it set up. The other 2 set it up at their next sign-in.",
    short: "10 of 12 set up",
    effect: "members without it set it up at their next sign-in",
  },
};

export type RuleId = keyof typeof RULES;

export const RULES_SAVED: Record<RuleId, boolean> = { requireSso: false, twoStep: true };
/** The demo opens with one unsaved edit so the save row has something to say. */
export const RULES_DRAFT: Record<RuleId, boolean> = { requireSso: true, twoStep: true };

/** The settings pattern's Delete workspace copy and type-to-confirm, kept as they are. */
export const DELETE_COPY = {
  zoneDescription: "Can't be undone. Owners only.",
  title: "Delete workspace",
  description: "Removes 1,284 invoices and 12 members. You type the name to confirm.",
  confirmTitle: `Delete ${WORKSPACE_NAME}?`,
  confirmDescription: "This removes every invoice, customer and agent in the workspace. It can’t be undone.",
};

/** Row icons outside the kit's curated set, passed as Lucide components. */
export const ICONS = { twoFactor: Smartphone, sso: KeyRound };
