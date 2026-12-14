import type { Ref } from "react";
import type { AvatarTone } from "../Avatar/Avatar.types";
import type { KitIcon } from "../Button/lucideName";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** Who acted: a person, an agent, or Northwind itself (system jobs, security checks). */
export type AuditLogActorKind = "person" | "agent" | "system";

/** What happened. "signed-in" with outcome "failed" reads Sign-in failed. */
export type AuditLogActionType =
  | "created"
  | "updated"
  | "deleted"
  | "approved"
  | "denied"
  | "ran"
  | "signed-in"
  | "permission-changed";

/** The kind of record the action touched. */
export type AuditLogResourceType = "agent" | "customer" | "invoice" | "plan" | "setting";

export interface AuditLogActor {
  kind: AuditLogActorKind;
  id: string;
  name: string;
  /** Person photo. */
  src?: string;
  /** Person Avatar fallback tint; left out, it is picked from the name. */
  tone?: AvatarTone;
  /** Agent icon. Bot when omitted; system events show Server. */
  icon?: KitIcon;
  /** The person an agent acted for. Shown as "on behalf of <name>" under the agent. */
  onBehalfOf?: { id: string; name: string };
}

export interface AuditLogResource {
  type: AuditLogResourceType;
  id: string;
  /** What the link says, like "INV-2041" or "Acme Logistics". */
  label: string;
  /** The customer an invoice belongs to, so the link opens Customer detail. */
  customerId?: string;
  /** The agent a plan belongs to, so the link opens Plan review. */
  agentId?: string;
}

/** One field an update changed. Leave before out for a field that was added, after out for one that was removed. */
export interface AuditLogChange {
  field: string;
  before?: string;
  after?: string;
}

export interface AuditLogEvent {
  id: string;
  /** When, as an ISO 8601 time. Sorts the Time column and fills <time datetime> and the exact time. */
  at: string;
  /** The day label, shown as given, like "Today · Friday 20 November". Events with the same day group together. Left out, the day comes from at (UTC), like "Friday 20 November". */
  day?: string;
  /** The clock label, shown as given, like "14:52". Left out, the exact time shows. */
  when?: string;
  actor: AuditLogActor;
  action: AuditLogActionType;
  /** "failed" turns signed-in into Sign-in failed (danger) and marks any other action Failed in words. */
  outcome?: "success" | "failed";
  resource?: AuditLogResource;
  /** One line on what happened, like "Changed the plan from Growth to Scale". */
  summary: string;
  /** Where it came from: the IP address and the client, like "Web app", "API" or "Agent runtime". */
  source: { ip?: string; client: string };
  /** What an update changed, shown in the drawer as Field / Before / After. */
  changes?: AuditLogChange[];
  /** The request behind the event, shown in the drawer. */
  request?: { method: string; path: string; requestId: string; userAgent?: string };
  /** The agent run the action was part of. Open run goes to Run / Handoffs. */
  run?: { runId: string; agentId: string };
}

/** Who to show: everyone, people, agents or Northwind's own jobs. */
export type AuditLogActorFilter = "all" | "people" | "agents" | "system";

export interface AuditLogFilters {
  actorKind: AuditLogActorFilter;
  /** Search words, matched against the actor, action, resource, summary and source. */
  query: string;
  /** One actor's id, or "all". */
  actorId: string;
  /** One action type, or "all". */
  action: AuditLogActionType | "all";
  /** One resource type, or "all". */
  resource: AuditLogResourceType | "all";
}

/** A date range, YYYY-MM-DD, as kit DateRangePicker gives it. */
export interface AuditLogRange {
  start: string;
  end?: string;
}

/** A row menu or drawer action. Each one is said in a kit Toast. */
export type AuditLogAction = "view" | "copy-id" | "filter-actor" | "open-resource";

/** An app nav row, or a resource the log links to. */
export type AuditLogDestination =
  | "overview"
  | "inbox"
  | "customers"
  | "agents"
  | "runs"
  | "settings"
  | "audit-log"
  | "customer"
  | "agent"
  | "plan"
  | "run";

export interface AuditLogNavigateDetail {
  customerId?: string;
  invoiceId?: string;
  agentId?: string;
  planId?: string;
  runId?: string;
  section?: string;
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type AuditLogWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type AuditLogUser = SettingsPreferencesUser;

export interface AuditLogScreenProps {
  /** The events in the range, newest first. Sample Northwind log when omitted. */
  events?: AuditLogEvent[];
  /** The event open in the detail drawer. Left out, the screen keeps it. null closes the drawer. */
  selectedId?: string | null;
  /** (id | null) => void. A row opens, or the drawer closes. */
  onSelect?: (id: string | null) => void;
  /** The filters. Left out, the screen keeps them, starting on All. */
  filters?: AuditLogFilters;
  /** (filters) => void. Any filter control, Filter by this actor, or Clear filters. */
  onFiltersChange?: (filters: AuditLogFilters) => void;
  /** The date range. Left out, the screen keeps it, starting on the last 7 days of the sample. */
  range?: AuditLogRange;
  /** (range) => void. The DateRangePicker's Apply. Fetch the events for the new range. */
  onRangeChange?: (range: AuditLogRange) => void;
  /** () => void. Export CSV in the header: export the events that match the filters. */
  onExport?: () => void;
  /** (action, id) => void. A row menu or drawer choice, with the event id. */
  onAction?: (action: AuditLogAction, id: string) => void;
  /** (destination, detail?) => void. App nav rows, resource links, Open resource and Open run. */
  onNavigate?: (destination: AuditLogDestination, detail?: AuditLogNavigateDetail) => void;
  /** More events exist past the loaded ones: shows Load more under the table. */
  hasMore?: boolean;
  /** () => void. Load more: fetch the next page and append it to events. The button reads Loading… until events grows or hasMore turns false. */
  onLoadMore?: () => void;
  workspace?: AuditLogWorkspace;
  user?: AuditLogUser;
  /** Header and filters stay (disabled); the rows are Skeletons; main is aria-busy. */
  loading?: boolean;
  /** No events yet. Also shown when events is []. */
  empty?: boolean;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
