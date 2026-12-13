/**
 * Example data for the team-members pattern: Northwind Studio's Team page on the Pro plan (example).
 * Replace it with your own. Dates and counts arrive pre-formatted from your app.
 */

export type TeamRole = "owner" | "admin" | "billing" | "member";
export type TeamStatus = "active" | "invited" | "inactive" | "expired";

export interface TeamPerson {
  id: string;
  /** A member's full name; an invite has none and shows its email as the name. */
  name?: string;
  email: string;
  role: TeamRole;
  status: TeamStatus;
  /** Last active for a member ("2 h ago"), when it was sent for an invite ("Sent 2 d ago"). */
  when: string;
  /** Who sent an invite and when it runs out, e.g. "Invited by Marco Li · expires in 5 days". */
  invitedBy?: string;
  you?: boolean;
  /** Behind "Show more" until it is opened. */
  more?: boolean;
}

export interface TeamRoleInfo {
  id: TeamRole;
  /** Singular, for a role Select, a Card or "Move to role". */
  label: string;
  /** Plural, for the group header. */
  group: string;
  /** One plain line on what the role can do. */
  can: string;
}

export const ROLES: TeamRoleInfo[] = [
  { id: "owner", label: "Owner", group: "Owner", can: "Everything, including billing, the plan and deleting the workspace" },
  { id: "admin", label: "Admin", group: "Admins", can: "Invite people, change roles, connect apps and set up agents" },
  { id: "billing", label: "Billing", group: "Billing", can: "Invoices, credit notes, dunning and payment settings; no member changes" },
  { id: "member", label: "Member", group: "Members", can: "Create and send invoices and credit notes; can't change billing, members or agents" },
];

/** The roles you can invite to or move people to (not Owner). */
export const ASSIGNABLE_ROLES = ROLES.filter((role) => role.id !== "owner");

export const PEOPLE: TeamPerson[] = [
  { id: "priya", name: "Priya Shah", email: "priya@northwind.example", role: "owner", status: "active", when: "Now", you: true },
  { id: "marco", name: "Marco Li", email: "marco@northwind.example", role: "admin", status: "active", when: "2 h ago" },
  { id: "dana", name: "Dana Whitfield", email: "dana@northwind.example", role: "admin", status: "active", when: "Yesterday" },
  { id: "rita", name: "Rita Sá", email: "rita@northwind.example", role: "billing", status: "active", when: "Yesterday" },
  { id: "bea", name: "Bea Lindqvist", email: "bea@northwind.example", role: "billing", status: "active", when: "4 d ago" },
  { id: "lena", name: "Lena Fischer", email: "lena@northwind.example", role: "billing", status: "inactive", when: "35 d ago" },
  {
    id: "kim",
    email: "kim.park@northwind.example",
    role: "billing",
    status: "expired",
    when: "Sent 14 d ago",
    invitedBy: "Invited by Priya Shah · expired 1 Dec",
  },
  { id: "ana", name: "Ana Kovač", email: "ana@northwind.example", role: "member", status: "active", when: "3 d ago" },
  { id: "tomas", name: "Tomás Reyes", email: "tomas@northwind.example", role: "member", status: "active", when: "6 d ago" },
  {
    id: "jon",
    email: "jon@northwind.example",
    role: "member",
    status: "invited",
    when: "Sent 2 d ago",
    invitedBy: "Invited by Marco Li · expires in 5 days",
  },
  { id: "omar", name: "Omar Haddad", email: "omar@northwind.example", role: "member", status: "active", when: "1 w ago", more: true },
  { id: "yuki", name: "Yuki Tanaka", email: "yuki@northwind.example", role: "member", status: "active", when: "2 w ago", more: true },
];

/** Just you: the owner alone on a new workspace. */
export const JUST_YOU: TeamPerson[] = PEOPLE.filter((person) => person.you);

/** Seats on the plan. Every invite holds a seat until it is revoked. Money is pre-formatted. */
export const SEATS = { plan: "Pro", limit: 15, extra: "extra seats $29 / month" };

export const STATUS_BADGE: Record<TeamStatus, { label: string; tone: "success" | "warning" | "neutral" }> = {
  active: { label: "Active", tone: "success" },
  invited: { label: "Invited", tone: "warning" },
  inactive: { label: "Inactive", tone: "warning" },
  expired: { label: "Expired", tone: "neutral" },
};

/** Tomás is selected on the example's first load, so the bulk actions show. */
export const DEFAULT_SELECTED = ["tomas"];

export const PAGE = {
  title: "Team",
  scope: "Workspace setting · applies to all {members} members",
  editors: "owners and admins can invite and change roles",
  search: "Search name or email",
  emptyTitle: "It’s just you so far",
  emptyDescription:
    "Invite the people who send invoices, chase payments or approve credit notes. Each person takes a seat when they accept; you have {free} left.",
  rolesHeading: "Roles at a glance",
  inviteMessage: "Welcome to Northwind billing!",
};
