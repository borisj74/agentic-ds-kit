import type { ActivityEvent, AnomalyAlternative, AnomalyCause, AnomalyChart, AnomalyImpact } from "agentic-ds-kit";

/** Sample anomaly for the AnomalyDetail docs: EU-West usage events stopped reaching billing. */

const LABELS = ["Sun 15:00", "17:00", "19:00", "21:00", "23:00", "Mon 01:00", "03:00", "05:00", "07:00"];

export const ANOMALY_CHART: AnomalyChart = {
  labels: LABELS,
  description: "Usage events per two hours from EU-West. Dashed: sent by the apps. Solid: received by billing.",
  series: [
    { label: "Received by billing", data: [2080, 2110, 2150, 2090, 736, 702, 688, 715, 730] },
    { label: "Sent by apps", data: [2090, 2120, 2160, 2100, 2140, 2050, 2030, 2110, 2170], dashed: true },
  ],
  tooltipNote: (index) => (index === 4 ? "The EU-West ingest key was rotated 6 minutes earlier." : undefined),
};

export const ANOMALY_IMPACT: AnomalyImpact[] = [
  { id: "events", label: "Events not billed", value: "9,412" },
  { id: "revenue", label: "Revenue at stake", value: "€21,600" },
  { id: "accounts", label: "Accounts", value: "38 of 412" },
  { id: "region", label: "Region", value: "EU-West only" },
];

export const ANOMALY_CAUSE: AnomalyCause = {
  title: "The EU-West ingest service still signs events with the old API key",
  description:
    "The key was rotated at 22:54 on Sunday, but the EU-West collector kept the old one. Billing rejects those events, and they wait in a 7-day queue, so none are lost yet.",
  confidence: "high",
  confidenceNote: "91%",
  source: "5 sources: audit log, collector config, ingest logs, app counts, CRM",
};

const watcher = { id: "usage-watcher", name: "Usage watcher", kind: "agent" as const };
const dev = { id: "dev", name: "Dev Mehta", kind: "person" as const };

export const ANOMALY_EVIDENCE: ActivityEvent[] = [
  { id: "e1", type: "change", actor: dev, verb: "rotated", object: "the ingest API key", at: "2026-11-30T22:54:00", detail: "Audit log · all regions" },
  { id: "e2", type: "change", actor: watcher, verb: "saw US and APAC reload", object: "the new key", at: "2026-11-30T22:58:00", detail: "Collector config · EU-West did not reload" },
  {
    id: "e3",
    type: "run",
    actor: watcher,
    verb: "found errors on",
    object: "EU-West ingest",
    at: "2026-11-30T23:00:00",
    detail: "401 invalid_signature · 9,412 since, 0 elsewhere",
    status: { label: "Failing", tone: "danger" },
  },
  { id: "e4", type: "run", actor: watcher, verb: "flagged", object: "the drop in billed usage", at: "2026-12-01T06:40:00", detail: "Billed usage against app counts" },
];

export const ANOMALY_ALTERNATIVES: AnomalyAlternative[] = [
  { id: "usage", label: "Customers used less", detail: "App counts are up 3.4%", verdict: "ruled-out" },
  { id: "price", label: "Price or plan change", detail: "No catalogue edits since 20 Nov", verdict: "ruled-out" },
  { id: "churn", label: "Accounts churned", detail: "All 38 are still active in the CRM", verdict: "ruled-out" },
  { id: "clock", label: "Clock skew on the collector", detail: "Not checked yet", verdict: "unverified" },
];
