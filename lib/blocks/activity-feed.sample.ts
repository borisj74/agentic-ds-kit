import type { ActivityActor, ActivityAgentItem, ActivityEvent } from "agentic-ds-kit";

/**
 * Sample workspace activity for the ActivityFeed docs: people and agents in a small product team.
 * Times hang off a fixed clock (Thu 12 Nov 2026, 14:30 UTC) so the server and the browser agree on
 * Today and Yesterday. Three pages: the first shows, Load more brings in the other two.
 */
export const ACTIVITY_NOW = Date.UTC(2026, 10, 12, 14, 30);
export const ACTIVITY_TIME_ZONE = "UTC";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const ago = (ms: number) => ACTIVITY_NOW - ms;

const maya: ActivityActor = { id: "maya", name: "Maya Chen" };
const tomas: ActivityActor = { id: "tomas", name: "Tomás Rivera" };
const priya: ActivityActor = { id: "priya", name: "Priya Nair" };
const sam: ActivityActor = { id: "sam", name: "Sam Okafor" };
const relay: ActivityActor = { id: "relay", name: "Relay", kind: "agent", initials: "RL" };
const scout: ActivityActor = { id: "scout", name: "Scout", kind: "agent", initials: "SC" };
const ledger: ActivityActor = { id: "ledger-bot", name: "Ledger", kind: "agent", initials: "LG" };

export const ACTIVITY_PAGES: ActivityEvent[][] = [
  [
    { id: "a01", type: "comment", actor: maya, verb: "commented on", object: "Pricing page copy", at: ago(12 * MIN), detail: "Can we lead with the yearly price and show monthly underneath?" },
    { id: "a02", type: "run", actor: relay, verb: "finished a run on", object: "Weekly churn report", at: ago(48 * MIN), detail: "412 accounts scored, 9 flagged as at risk.", status: { label: "Done", tone: "success" } },
    { id: "a03", type: "change", actor: tomas, verb: "merged", object: "PR #482 Usage meter tooltips", at: ago(1 * HOUR + 20 * MIN) },
    { id: "a04", type: "run", actor: scout, verb: "stopped a run on", object: "Competitor price scan", at: ago(2 * HOUR + 5 * MIN), detail: "Two sources timed out after 3 retries.", status: { label: "Failed", tone: "danger" } },
    { id: "a05", type: "member", actor: priya, verb: "invited", object: "Lena Fischer to Design", at: ago(3 * HOUR + 40 * MIN) },
    { id: "a06", type: "comment", actor: sam, verb: "replied on", object: "Onboarding checklist", at: ago(5 * HOUR + 10 * MIN), detail: "Agreed. Let's drop the second survey step." },
    { id: "a07", type: "billing", actor: ledger, verb: "recorded payment for", object: "invoice INV-1042", at: ago(15 * HOUR), detail: "€1,240.00 by card ending 4242.", status: { label: "Paid", tone: "success" } },
    { id: "a08", type: "change", actor: maya, verb: "edited", object: "Q4 launch plan", at: ago(18 * HOUR + 30 * MIN) },
    { id: "a09", type: "comment", actor: tomas, verb: "commented on", object: "Incident 2211 review", at: ago(20 * HOUR), detail: "The retry storm started at 03:12, not 03:40." },
    { id: "a10", type: "run", actor: relay, verb: "asked for approval on", object: "Refund for Acme Corp", at: ago(22 * HOUR + 15 * MIN), status: { label: "Waiting", tone: "warning" } },
    { id: "a11", type: "member", actor: sam, verb: "changed the role of", object: "Diego Alves to Admin", at: ago(1 * DAY + 2 * HOUR) },
    { id: "a12", type: "change", actor: scout, verb: "opened", object: "PR #479 Update competitor list", at: ago(2 * DAY + 3 * HOUR) },
  ],
  [
    { id: "b01", type: "comment", actor: priya, verb: "commented on", object: "Settings redesign", at: ago(2 * DAY + 6 * HOUR), detail: "The danger zone needs more space above it." },
    { id: "b02", type: "billing", actor: maya, verb: "upgraded the workspace to", object: "Team plan", at: ago(2 * DAY + 9 * HOUR), status: { label: "Upgraded", tone: "info" } },
    { id: "b03", type: "run", actor: ledger, verb: "finished a run on", object: "October reconciliation", at: ago(3 * DAY + 1 * HOUR), detail: "All 318 payouts matched.", status: { label: "Done", tone: "success" } },
    { id: "b04", type: "change", actor: tomas, verb: "deployed", object: "api v2.14.0 to production", at: ago(3 * DAY + 5 * HOUR) },
    { id: "b05", type: "member", actor: maya, verb: "removed", object: "a guest from Marketing", at: ago(4 * DAY) },
    { id: "b06", type: "comment", actor: relay, verb: "commented on", object: "Weekly churn report", at: ago(4 * DAY + 2 * HOUR), detail: "Churn risk moved most in the Starter plan this week.", canReply: true },
  ],
  [
    { id: "c01", type: "billing", actor: ledger, verb: "flagged", object: "invoice INV-1031", at: ago(5 * DAY + 3 * HOUR), detail: "Card declined twice.", status: { label: "Past due", tone: "danger" } },
    { id: "c02", type: "change", actor: priya, verb: "published", object: "Brand guidelines v3", at: ago(6 * DAY) },
    { id: "c03", type: "member", actor: sam, verb: "joined", object: "the workspace", at: ago(7 * DAY + 4 * HOUR) },
    { id: "c04", type: "run", actor: scout, verb: "started", object: "Competitor price scan", at: ago(8 * DAY), status: { label: "Scheduled", tone: "neutral" } },
  ],
];

/** variant="digest": the handover since Wed 18:00. Two events wait on someone; the rest fold by person or agent. */
export const DIGEST_SINCE = ACTIVITY_NOW - 20 * HOUR - 30 * MIN;

const NEEDS_YOU: Record<string, ActivityEvent["needsYou"]> = {
  a10: { reason: "Sits with you since yesterday 16:15, the oldest open item", action: "Review" },
  a04: { reason: "Two sources timed out after 3 retries. Today 12:25", action: "Open run" },
};

export const DIGEST_EVENTS: ActivityEvent[] = ACTIVITY_PAGES[0]
  // What happened since, plus anything older that still waits on someone.
  .filter((event) => (event.at as number) >= DIGEST_SINCE || NEEDS_YOU[event.id])
  .map((event) => (NEEDS_YOU[event.id] ? { ...event, needsYou: NEEDS_YOU[event.id] } : event));

/** Events that arrive while the page is open, newest last; each is newer than everything above. */
export const LIVE_EVENTS: ActivityEvent[] = [
  { id: "l01", type: "comment", actor: priya, verb: "commented on", object: "Pricing page copy", at: ago(6 * MIN), detail: "Yearly first works. Keep the monthly price one line under it." },
  { id: "l02", type: "run", actor: relay, verb: "asked for approval on", object: "Refund for Globex", at: ago(2 * MIN), status: { label: "Waiting", tone: "warning" } },
  { id: "l03", type: "change", actor: tomas, verb: "merged", object: "PR #486 Yearly price toggle", at: ago(1 * MIN) },
];

const northwind: ActivityActor = { id: "northwind", name: "Northwind Ltd" };
const billingAgent: ActivityActor = { id: "billing-agent", name: "Billing agent", kind: "agent", initials: "BA" };

/** One record's history for variant="history": invoice INV-1842 for Northwind, newest first. */
export const INVOICE_STATUS_CHIPS = ["Created", "Sent", "Viewed", "Paid", "Refunded"];

export const INVOICE_HISTORY: ActivityEvent[] = [
  { id: "i5", type: "billing", actor: maya, verb: "refunded", object: "INV-1842", at: Date.UTC(2026, 10, 12, 14, 12), detail: "€420.00 credit on the overage line", status: { label: "Refunded" } },
  { id: "i4", type: "billing", actor: northwind, verb: "viewed", object: "INV-1842", at: Date.UTC(2026, 10, 12, 9, 4), status: { label: "Viewed" } },
  { id: "i3", type: "billing", actor: maya, verb: "marked", object: "INV-1842 paid", at: Date.UTC(2026, 10, 11, 16, 40), detail: "€2,400.00, Pro plan", status: { label: "Paid", tone: "success" } },
  { id: "i2", type: "billing", actor: billingAgent, verb: "sent", object: "INV-1842", at: Date.UTC(2026, 10, 11, 11, 18), detail: "to finance@northwind.example", status: { label: "Sent" } },
  { id: "i1", type: "billing", actor: maya, verb: "created", object: "INV-1842", at: Date.UTC(2026, 10, 9, 10, 2), detail: "Pro plan, Nov 2026", status: { label: "Created" } },
];

/** variant="agent": the Collections agent's steps today. The newest can still be undone. */
export const AGENT_STEPS: ActivityAgentItem[] = [
  { id: "s4", at: ACTIVITY_NOW - 4 * MIN, actor: { id: "collections", name: "Collections agent", kind: "agent" }, sentence: "Sent a reminder for INV-1842 to Northwind", meta: "Collections agent · Gmail · Overdue follow-up · On its own", reason: "INV-1842 is 7 days overdue.", undo: { until: ACTIVITY_NOW + 26 * MIN, onUndo: () => {} } },
  { id: "s3", at: ACTIVITY_NOW - 50 * MIN, actor: { id: "collections", name: "Collections agent", kind: "agent" }, sentence: "Paused dunning for Acme Corp", meta: "Collections agent · Billing · Overdue follow-up · Allowed by Maya Chen", reason: "A refund for Acme Corp is waiting on approval.", state: "final" },
  { id: "s2", at: ACTIVITY_NOW - 2 * HOUR, actor: { id: "collections", name: "Collections agent", kind: "agent" }, sentence: "Drafted a payment plan for Globex", meta: "Collections agent · Docs · Overdue follow-up · On its own", state: "undone", note: "Undone by Maya Chen: Globex pays in full on Friday." },
  { id: "s1", at: ACTIVITY_NOW - 3 * HOUR, actor: { id: "maya", name: "Maya Chen", kind: "person" }, sentence: "Started the overdue follow-up", meta: "Maya Chen · Billing · Overdue follow-up" },
];
