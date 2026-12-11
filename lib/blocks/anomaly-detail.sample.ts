import type {
  ActivityEvent,
  AnomalyAlternative,
  AnomalyCause,
  AnomalyChart,
  AnomalyDeadline,
  AnomalyImpact,
} from "agentic-ds-kit";

/**
 * Sample anomaly for the AnomalyDetail docs: EU-West usage events stopped reaching billing after a
 * key rotation. One calendar throughout: Sun 30 Nov → Mon 1 Dec 2025. The chart's numbered markers,
 * the cause's evidence and the Evidence rail share one set of numbers (1–4).
 */

const LABELS = ["Sun 15:00", "17:00", "19:00", "21:00", "23:00", "Mon 01:00", "03:00", "05:00", "07:00"];

export const ANOMALY_LEAD = "Flagged by Usage watcher at 06:40 on Mon 1 Dec";

export const ANOMALY_DEADLINE: AnomalyDeadline = {
  label: "The first queued events expire Sun 7 Dec at 22:54",
  note: "6 days left, nothing lost yet",
};

export const ANOMALY_CHART: AnomalyChart = {
  labels: LABELS,
  description: "EU-West usage events every two hours: what the apps sent against what billing received.",
  series: [
    {
      label: "Sent by apps",
      data: [2080, 2110, 2150, 2090, 2140, 2050, 2030, 2110, 2180],
      color: "var(--text-fg-subtle)",
      endLabel: true,
    },
    {
      label: "Received by billing",
      data: [2080, 2110, 2150, 2090, 2140, 736, 702, 688, 740],
      color: "var(--fill-brand)",
      endLabel: true,
    },
  ],
  fillBetween: {
    upper: 0,
    lower: 1,
    label: "Held, not billed",
    tone: "caution",
    callout: {
      value: "9,412",
      text: "events held, not billed",
      detail: "Since 23:00 · billing rejects the old key",
      narrowText: "held, not billed",
    },
  },
  markers: [
    {
      index: 4,
      steps: [{ n: 1 }, { n: 2 }, { n: 3, tone: "danger" }],
      label: "Key rotated 22:54",
    },
    { index: 8, steps: [{ n: 4, tone: "brand" }], label: "Flagged 06:40" },
  ],
  gridValues: [1000, 2000],
  legend: "narrow",
  tooltipNote: (index) => (index === 4 ? "The EU-West ingest key was rotated at 22:54." : undefined),
};

export const ANOMALY_IMPACT: AnomalyImpact[] = [
  { id: "events", label: "Events not billed", value: "9,412" },
  { id: "revenue", label: "Revenue at stake", value: "€21,600" },
  { id: "accounts", label: "Accounts", value: "38 of 412" },
  { id: "invoice", label: "Next invoice run", value: "Thu 4 Dec" },
];

export const ANOMALY_CAUSE: AnomalyCause = {
  title: "The EU-West ingest service still signs events with the old API key",
  description:
    "The collector in EU-West never reloaded after the rotation. Billing rejects its events and holds them in a 7-day queue, so none are lost yet.",
  confidence: "high",
  confidenceNote: "91%",
  source: "5 sources: audit log, collector config, ingest logs, app counts, CRM",
  evidenceIds: ["e1", "e2", "e3"],
};

const watcher = { id: "usage-watcher", name: "Usage watcher", kind: "agent" as const };
const dev = { id: "dev", name: "Dev Mehta", kind: "person" as const };

export const ANOMALY_EVIDENCE: ActivityEvent[] = [
  { id: "e1", type: "change", actor: dev, verb: "rotated", object: "the ingest API key", at: "2025-11-30T22:54:00", detail: "Audit log · all regions" },
  { id: "e2", type: "change", actor: watcher, verb: "saw US and APAC reload", object: "the new key", at: "2025-11-30T22:58:00", detail: "Collector config · EU-West did not reload" },
  {
    id: "e3",
    type: "run",
    actor: watcher,
    verb: "found errors on",
    object: "EU-West ingest",
    at: "2025-11-30T23:00:00",
    detail: "401 invalid_signature · 9,412 since, 0 elsewhere",
    status: { label: "Failing", tone: "danger" },
  },
  { id: "e4", type: "run", actor: watcher, verb: "flagged", object: "the drop in billed usage", at: "2025-12-01T06:40:00", detail: "Billed usage against app counts" },
];

export const ANOMALY_ALTERNATIVES: AnomalyAlternative[] = [
  { id: "usage", label: "Customers used less", detail: "App counts are up 3.4% over the same hours", verdict: "ruled-out" },
  { id: "price", label: "Price or plan change", detail: "No catalogue edits since 20 Nov", verdict: "ruled-out" },
  { id: "churn", label: "Accounts churned", detail: "All 38 are still active in the CRM", verdict: "ruled-out" },
  { id: "clock", label: "Clock skew on the collector", detail: "Unlikely, but not checked yet", verdict: "unverified" },
];
