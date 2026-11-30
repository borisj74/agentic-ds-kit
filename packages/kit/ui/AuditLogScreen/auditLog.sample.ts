import { BellRing, ChartLine, HandCoins, Inbox, Undo2 } from "lucide-react";
import type { AuditLogActor, AuditLogEvent, AuditLogRange, AuditLogUser, AuditLogWorkspace } from "./AuditLogScreen.types";

/* The same Northwind people, agents and customer as the other screens, on the same fixed day
   (2026-11-20, sample clock 15:00 UTC), so times read the same on the server and in the browser. */
const DANA: AuditLogActor = { kind: "person", id: "dana", name: "Dana Whit", tone: "info" };
const SAM: AuditLogActor = { kind: "person", id: "sam", name: "Sam Okafor", tone: "neutral" };
const LEE: AuditLogActor = { kind: "person", id: "lee", name: "Lee Park", tone: "info" };
const RIO: AuditLogActor = { kind: "person", id: "rio", name: "Rio Santos", tone: "accent" };
const ALEX: AuditLogActor = { kind: "person", id: "alex", name: "Alex Morgan", tone: "success" };
const PRIYA: AuditLogActor = { kind: "person", id: "priya", name: "Priya Shah", tone: "warning" };

const REFUNDS: AuditLogActor = { kind: "agent", id: "refunds", name: "Refunds", icon: Undo2 };
const DUNNING: AuditLogActor = { kind: "agent", id: "dunning", name: "Dunning", icon: BellRing };
const COLLECTIONS: AuditLogActor = { kind: "agent", id: "collections", name: "Collections", icon: HandCoins };
const INTAKE: AuditLogActor = { kind: "agent", id: "invoice-intake", name: "Invoice intake", icon: Inbox };
const REPORTS: AuditLogActor = { kind: "agent", id: "revenue-reports", name: "Revenue reports", icon: ChartLine };

const SYSTEM: AuditLogActor = { kind: "system", id: "system", name: "Northwind" };

const ACME = { type: "customer" as const, id: "acme-logistics", label: "Acme Logistics" };
const WEB = (ip: string) => ({ ip, client: "Web app" });
const RUNTIME = { client: "Agent runtime" };
const BROWSER = "Chrome 131 on macOS";

/** The Northwind audit log for 14–20 November: 20 events, newest first. */
export const SAMPLE_AUDIT_EVENTS: AuditLogEvent[] = [
  {
    id: "evt_8f2a01",
    at: "2026-11-20T14:52:10Z",
    when: "8 min ago",
    actor: DANA,
    action: "approved",
    resource: ACME,
    summary: "Approved Refunds’ $180 refund to Acme Logistics",
    source: WEB("203.0.113.24"),
    request: { method: "POST", path: "/v1/approvals/apr_5531/approve", requestId: "req_7Hk2mQ", userAgent: BROWSER },
    run: { runId: "run-refunds-1182", agentId: "refunds" },
  },
  {
    id: "evt_8f29c4",
    at: "2026-11-20T14:48:02Z",
    when: "12 min ago",
    actor: REFUNDS,
    action: "ran",
    resource: { type: "agent", id: "refunds", label: "Refunds" },
    summary: "Asked for approval to refund $180 to Acme Logistics",
    source: RUNTIME,
    request: { method: "POST", path: "/v1/approvals", requestId: "req_7Hk1zA" },
    run: { runId: "run-refunds-1182", agentId: "refunds" },
  },
  {
    id: "evt_8f2871",
    at: "2026-11-20T14:31:45Z",
    when: "28 min ago",
    actor: ALEX,
    action: "permission-changed",
    resource: { type: "setting", id: "members", label: "Members and roles" },
    summary: "Changed Lee Park’s role from Member to Admin",
    source: WEB("203.0.113.8"),
    changes: [
      { field: "Role", before: "Member", after: "Admin" },
      { field: "Can approve refunds", before: "No", after: "Yes" },
    ],
    request: { method: "PATCH", path: "/v1/members/lee", requestId: "req_7Hj9Pw", userAgent: BROWSER },
  },
  {
    id: "evt_8f2703",
    at: "2026-11-20T14:05:19Z",
    when: "55 min ago",
    actor: { ...INTAKE, onBehalfOf: { id: "priya", name: "Priya Shah" } },
    action: "deleted",
    resource: { type: "invoice", id: "INV-2041", label: "INV-2041", customerId: "acme-logistics" },
    summary: "Deleted draft INV-2041 ($2,400), a duplicate of INV-2040",
    source: RUNTIME,
    changes: [
      { field: "Status", before: "Draft" },
      { field: "Amount", before: "$2,400.00" },
    ],
    request: { method: "DELETE", path: "/v1/invoices/INV-2041", requestId: "req_7Hj4Lc" },
    run: { runId: "run-intake-77", agentId: "invoice-intake" },
  },
  {
    id: "evt_8f2650",
    at: "2026-11-20T13:40:33Z",
    when: "1 hr ago",
    actor: SAM,
    action: "signed-in",
    outcome: "failed",
    summary: "Wrong password, third try from a new device in Lisbon",
    source: WEB("198.51.100.77"),
    request: { method: "POST", path: "/v1/sessions", requestId: "req_7Hi8Rt", userAgent: "Firefox 133 on Windows" },
  },
  {
    id: "evt_8f2512",
    at: "2026-11-20T13:12:08Z",
    when: "2 hr ago",
    actor: LEE,
    action: "approved",
    resource: { type: "plan", id: "plan-dunning-nov", label: "Retry November failed payments", agentId: "dunning" },
    summary: "Approved Dunning’s plan: 6 steps, about 4 min",
    source: WEB("203.0.113.51"),
    request: { method: "POST", path: "/v1/plans/plan-dunning-nov/approve", requestId: "req_7Hh2Xe", userAgent: BROWSER },
    run: { runId: "run-dunning-311", agentId: "dunning" },
  },
  {
    id: "evt_8f24a9",
    at: "2026-11-20T12:58:40Z",
    when: "2 hr ago",
    actor: { ...DUNNING, onBehalfOf: { id: "dana", name: "Dana Whit" } },
    action: "ran",
    resource: { type: "agent", id: "dunning", label: "Dunning" },
    summary: "Retried 14 failed payments; 9 went through",
    source: RUNTIME,
    run: { runId: "run-dunning-311", agentId: "dunning" },
  },
  {
    id: "evt_8f2388",
    at: "2026-11-20T12:20:14Z",
    when: "3 hr ago",
    actor: SAM,
    action: "denied",
    resource: ACME,
    summary: "Denied Collections’ late-fee waiver email to Acme Logistics",
    source: WEB("198.51.100.12"),
    request: { method: "POST", path: "/v1/approvals/apr_5520/deny", requestId: "req_7Hg0Nb", userAgent: BROWSER },
    run: { runId: "run-collections-52", agentId: "collections" },
  },
  {
    id: "evt_8f2217",
    at: "2026-11-20T11:47:51Z",
    when: "3 hr ago",
    actor: DANA,
    action: "updated",
    resource: ACME,
    summary: "Moved Acme Logistics from Growth to Scale and added 20 seats",
    source: WEB("203.0.113.24"),
    changes: [
      { field: "Plan", before: "Growth", after: "Scale" },
      { field: "Seats", before: "40", after: "60" },
      { field: "Billing email", before: "ap@acme.example", after: "billing@acme.example" },
      { field: "PO number", after: "PO-88120" },
    ],
    request: { method: "PATCH", path: "/v1/customers/acme-logistics", requestId: "req_7Hf3Qm", userAgent: BROWSER },
  },
  {
    id: "evt_8f2106",
    at: "2026-11-20T11:02:27Z",
    when: "4 hr ago",
    actor: ALEX,
    action: "updated",
    resource: { type: "setting", id: "approval-rules", label: "Approval rules" },
    summary: "Raised the refund approval limit to $500",
    source: WEB("203.0.113.8"),
    changes: [{ field: "Refunds need approval above", before: "$250", after: "$500" }],
    request: { method: "PATCH", path: "/v1/settings/approval-rules", requestId: "req_7He1Kd", userAgent: BROWSER },
  },
  {
    id: "evt_8f1fe0",
    at: "2026-11-20T10:30:00Z",
    when: "4 hr ago",
    actor: SYSTEM,
    action: "ran",
    summary: "Nightly invoice sync: 212 invoices, no errors",
    source: { client: "Scheduler" },
  },
  {
    id: "evt_8f1e9c",
    at: "2026-11-20T09:55:12Z",
    when: "5 hr ago",
    actor: COLLECTIONS,
    action: "created",
    resource: { type: "invoice", id: "INV-2038", label: "INV-2038", customerId: "acme-logistics" },
    summary: "Created a payment reminder for INV-2038, 4 days late",
    source: RUNTIME,
    run: { runId: "run-collections-51", agentId: "collections" },
  },
  {
    id: "evt_8f1d71",
    at: "2026-11-20T09:14:36Z",
    when: "6 hr ago",
    actor: PRIYA,
    action: "signed-in",
    summary: "Signed in with SSO",
    source: { ip: "203.0.113.40", client: "SSO" },
    request: { method: "POST", path: "/v1/sessions/sso", requestId: "req_7Hb7Fs", userAgent: BROWSER },
  },
  {
    id: "evt_8f1c40",
    at: "2026-11-20T08:40:09Z",
    when: "6 hr ago",
    actor: ALEX,
    action: "created",
    resource: { type: "agent", id: "tax", label: "Tax" },
    summary: "Created the Tax agent as a Draft",
    source: WEB("203.0.113.8"),
    request: { method: "POST", path: "/v1/agents", requestId: "req_7Ha2Ty", userAgent: BROWSER },
  },
  {
    id: "evt_8f1a11",
    at: "2026-11-19T17:20:44Z",
    when: "Yesterday",
    actor: RIO,
    action: "permission-changed",
    resource: { type: "agent", id: "refunds", label: "Refunds" },
    summary: "Let Refunds ask before refunding above $250",
    source: WEB("198.51.100.30"),
    changes: [{ field: "Refund above $250", before: "Not allowed", after: "Asks first" }],
    request: { method: "PATCH", path: "/v1/agents/refunds/permissions", requestId: "req_7GzQ1a", userAgent: BROWSER },
  },
  {
    id: "evt_8f18f2",
    at: "2026-11-19T16:05:03Z",
    when: "Yesterday",
    actor: { ...INTAKE, onBehalfOf: { id: "priya", name: "Priya Shah" } },
    action: "created",
    resource: { type: "invoice", id: "INV-2041", label: "INV-2041", customerId: "acme-logistics" },
    summary: "Drafted INV-2041 ($2,400) from an emailed PO",
    source: RUNTIME,
    run: { runId: "run-intake-76", agentId: "invoice-intake" },
  },
  {
    id: "evt_8f17b5",
    at: "2026-11-19T15:10:58Z",
    when: "Yesterday",
    actor: REPORTS,
    action: "ran",
    resource: { type: "agent", id: "revenue-reports", label: "Revenue reports" },
    summary: "Built the November MRR report and sent it to Finance",
    source: RUNTIME,
    run: { runId: "run-reports-19", agentId: "revenue-reports" },
  },
  {
    id: "evt_8f1680",
    at: "2026-11-19T11:00:21Z",
    when: "Yesterday",
    actor: LEE,
    action: "deleted",
    resource: { type: "setting", id: "webhooks", label: "Webhooks" },
    summary: "Removed the old invoices.paid webhook",
    source: WEB("203.0.113.51"),
    changes: [
      { field: "URL", before: "https://hooks.northwind.example/paid" },
      { field: "Events", before: "invoices.paid" },
    ],
    request: { method: "DELETE", path: "/v1/webhooks/wh_204", requestId: "req_7GwE8u", userAgent: BROWSER },
  },
  {
    id: "evt_8f1422",
    at: "2026-11-18T22:00:00Z",
    when: "Nov 18",
    actor: SYSTEM,
    action: "updated",
    resource: { type: "setting", id: "api-keys", label: "API keys" },
    summary: "Rotated the webhook signing key on schedule",
    source: { client: "Scheduler" },
    changes: [{ field: "Signing key", before: "whsec_…41f", after: "whsec_…9c2" }],
  },
  {
    id: "evt_8f1309",
    at: "2026-11-18T10:42:17Z",
    when: "Nov 18",
    actor: DANA,
    action: "approved",
    resource: ACME,
    summary: "Approved Refunds’ $60 credit to Acme Logistics",
    source: WEB("203.0.113.24"),
    run: { runId: "run-refunds-1160", agentId: "refunds" },
  },
];

/** The last 7 days of the sample. */
export const SAMPLE_AUDIT_RANGE: AuditLogRange = { start: "2026-11-14", end: "2026-11-20" };

export const SAMPLE_AUDIT_WORKSPACE: AuditLogWorkspace = { name: "Northwind" };
export const SAMPLE_AUDIT_USER: AuditLogUser = { name: "Alex Morgan", email: "alex@northwind.example" };
