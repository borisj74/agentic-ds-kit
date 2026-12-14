import type { CommentMember, ThreadComment } from "../CommentThread/CommentThread.types";
import type {
  IncidentAffected,
  IncidentAffectedStatus,
  IncidentEvent,
  IncidentInfo,
  IncidentMetric,
  IncidentPerson,
  IncidentPostmortem,
  IncidentProposal,
  IncidentTask,
  IncidentUser,
  IncidentWorkspace,
} from "./IncidentTimelineScreen.types";

/**
 * Sample incident: payment run PR-2291 failed at 02:14 on 30 Nov 2026 because the card processor's
 * API key had expired. 1,204 charges ($312K) were not sent. The Payments agent retried twice, Priya
 * paused the run, Marco rotated the key, and the agent's batched retry recovered most of it.
 */

export type IncidentSampleStage = "investigating" | "awaiting-approval" | "mitigated" | "resolved";

export const SAMPLE_INCIDENT_WORKSPACE: IncidentWorkspace = { name: "Northwind" };
export const SAMPLE_INCIDENT_USER: IncidentUser = { id: "alex", name: "Alex Morgan", email: "alex@northwind.example" };

const PRIYA: IncidentPerson = { id: "priya", name: "Priya Shah" };
const MARCO: IncidentPerson = { id: "marco", name: "Marco Diaz" };
const SAM: IncidentPerson = { id: "sam", name: "Sam Lee" };
const ALEX: IncidentPerson = { id: "alex", name: "Alex Morgan" };

const DAY = "2026-11-30";
const at = (time: string) => `${DAY}T${time}:00`;

const SYSTEM = { id: "scheduler", name: "Run scheduler", kind: "system" as const, initials: "RS" };
const ALERTS = { id: "alerts", name: "Alerting", kind: "system" as const, initials: "AL" };
const AGENT = { id: "payments-agent", name: "Payments agent", kind: "agent" as const, initials: "PA" };
const person = (who: IncidentPerson) => ({ id: who.id, name: who.name, kind: "person" as const });

const PROPOSAL_EVENT = "e-proposal";

/** Every event, oldest first, with the stage it first shows in. */
const EVENTS: { stage: IncidentSampleStage; event: IncidentEvent }[] = [
  {
    stage: "investigating",
    event: {
      id: "e-failed",
      at: at("02:14"),
      actor: SYSTEM,
      sentence: "Payment run PR-2291 failed: the processor answered 401 Unauthorized",
      meta: "Run scheduler · System · Payment runs",
      reason: "The processor rejected the key ending 7Q2 on the first charge",
      detail: {
        facts: [
          { label: "Run", value: "PR-2291 · nightly card run" },
          { label: "Charges in run", value: "1,204" },
          { label: "Sent", value: "0" },
        ],
        payload: JSON.stringify(
          { run: "PR-2291", status: "failed", http_status: 401, error: "invalid_api_key", charges_total: 1204, charges_sent: 0, amount_usd: 312480 },
          null,
          2,
        ),
        logs: "02:14:02 POST /v1/charges batch=1 → 401 invalid_api_key\n02:14:02 run PR-2291 stopped after first batch\n02:14:03 alert billing-oncall raised (SEV-1)",
      },
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-paged",
      at: at("02:15"),
      actor: ALERTS,
      sentence: "Paged the billing on-call: Priya Shah",
      meta: "Alerting · System · SEV-1 rule",
      detail: { facts: [{ label: "Rule", value: "Payment run failed with money at risk over $50K" }] },
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-retry-1",
      at: at("02:16"),
      actor: AGENT,
      sentence: "Retried PR-2291, attempt 1 of 2: failed with 401",
      meta: "Payments agent · Agent · Payment runs · On its own",
      detail: {
        toolCall: {
          name: "payments.retry_run",
          summary: "PR-2291 · first batch",
          status: "error",
          duration: "1.2s",
          args: { run: "PR-2291", batch: 1 },
          error: ["401 Unauthorized: invalid_api_key"],
          attempt: { n: 1, max: 2 },
        },
      },
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-retry-2",
      at: at("02:21"),
      actor: AGENT,
      sentence: "Retried PR-2291, attempt 2 of 2: failed with 401",
      meta: "Payments agent · Agent · Payment runs · On its own",
      reason: "Same error twice, so it stopped retrying and asked a person",
      detail: {
        toolCall: {
          name: "payments.retry_run",
          summary: "PR-2291 · first batch",
          status: "error",
          duration: "1.1s",
          args: { run: "PR-2291", batch: 1 },
          error: ["401 Unauthorized: invalid_api_key"],
          attempt: { n: 2, max: 2 },
        },
      },
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-ack",
      at: at("02:23"),
      actor: person(PRIYA),
      sentence: "Took ownership of the incident",
      meta: "Priya Shah · Person · Billing on-call",
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-paused",
      at: at("02:26"),
      actor: person(PRIYA),
      sentence: "Paused payment run PR-2291",
      meta: "Priya Shah · Person · Payment runs",
      reason: "No more attempts against the processor until the cause is known",
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-comment",
      at: at("02:31"),
      actor: person(PRIYA),
      sentence: "Commented: “The processor dashboard says our API key expired at midnight UTC.”",
      meta: "Priya Shah · Person · Comment",
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-cause",
      at: at("02:38"),
      actor: AGENT,
      sentence: "Matched the 401s to the expired processor API key",
      meta: "Payments agent · Agent · Diagnosis",
      reason: "Key ending 7Q2 expired 30 Nov 00:00 UTC; every 401 since then names it",
      detail: {
        toolCall: {
          name: "match_errors_to_credentials",
          status: "done",
          duration: "1.2s",
          result: "Read 1,204 processor responses. All 1,204 are 401 and all name the key ending 7Q2, which expired 30 Nov 00:00 UTC.",
        },
        logs: [
          '02:14:03  POST /charges  401  key=…7Q2  "api key expired"',
          '02:14:03  POST /charges  401  key=…7Q2  "api key expired"',
          '02:16:11  POST /charges  401  key=…7Q2  "api key expired"',
        ].join("\n"),
        logsTotal: 1204,
      },
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-rotated",
      at: at("02:52"),
      actor: person(MARCO),
      sentence: "Rotated the processor API key",
      meta: "Marco Diaz · Person · Platform",
      reason: "New key ending K8M, valid for 12 months",
    },
  },
  {
    stage: "investigating",
    event: {
      id: "e-auth",
      at: at("02:55"),
      actor: { id: "health", name: "Health checks", kind: "system", initials: "HC" },
      sentence: "Processor auth check passed with the new key",
      meta: "Health checks · System · Card processor",
      detail: { payload: JSON.stringify({ check: "processor_auth", status: "pass", latency_ms: 182, key: "…K8M" }, null, 2) },
    },
  },
  {
    stage: "awaiting-approval",
    event: {
      id: PROPOSAL_EVENT,
      at: at("03:02"),
      actor: AGENT,
      sentence: "Proposed: retry 1,204 charges in batches of 200",
      meta: "Payments agent · Agent · Waiting on a person",
      reason: "It stops by itself if more than 2% of a batch fails",
      proposalId: "p-retry",
    },
  },
  {
    stage: "mitigated",
    event: {
      id: "e-approved",
      at: at("03:09"),
      actor: person(PRIYA),
      sentence: "Approved the retry plan",
      meta: "Priya Shah · Person · Approval",
    },
  },
  {
    stage: "mitigated",
    event: {
      id: "e-batch-1",
      at: at("03:10"),
      actor: AGENT,
      sentence: "Started batch 1 of 7: 200 charges",
      meta: "Payments agent · Agent · Payment runs · Approved by Priya Shah",
    },
  },
  {
    stage: "mitigated",
    event: {
      id: "e-batch-4",
      at: at("03:41"),
      actor: AGENT,
      sentence: "Sent batches 1 to 4: 742 of 1,204 charges, $188K recovered",
      meta: "Payments agent · Agent · Payment runs",
      reason: "0.4% declined, under the 2% stop line",
    },
  },
  {
    stage: "resolved",
    event: {
      id: "e-batch-7",
      at: at("04:26"),
      actor: AGENT,
      sentence: "Sent all 7 batches: 1,171 charges succeeded, 33 declined",
      meta: "Payments agent · Agent · Payment runs",
      reason: "$303K recovered; the 33 declines are ordinary card declines",
    },
  },
  {
    stage: "resolved",
    event: {
      id: "e-dunning",
      at: at("04:31"),
      actor: AGENT,
      sentence: "Started dunning for the 33 declined cards",
      meta: "Payments agent · Agent · Collections · On its own",
    },
  },
  {
    stage: "resolved",
    event: {
      id: "e-resumed",
      at: at("04:40"),
      actor: person(PRIYA),
      sentence: "Resumed the nightly payment schedule",
      meta: "Priya Shah · Person · Payment runs",
    },
  },
  {
    stage: "resolved",
    event: {
      id: "e-resolved",
      at: at("05:20"),
      actor: person(PRIYA),
      sentence: "Marked the incident resolved",
      meta: "Priya Shah · Person · Incident",
    },
  },
];

const ORDER: IncidentSampleStage[] = ["investigating", "awaiting-approval", "mitigated", "resolved"];
const reached = (stage: IncidentSampleStage, upTo: IncidentSampleStage) => ORDER.indexOf(stage) <= ORDER.indexOf(upTo);

const NOW: Record<IncidentSampleStage, string> = {
  investigating: at("02:58"),
  "awaiting-approval": at("03:05"),
  mitigated: at("03:52"),
  resolved: at("05:24"),
};

const PROPOSAL: IncidentProposal = {
  id: "p-retry",
  agent: "Payments agent",
  title: "Retry 1,204 charges in batches of 200?",
  description: "PR-2291 failed because the processor API key expired. The key is rotated and the auth check passed.",
  risk: "medium",
  action: { kind: "command", command: "payments retry --run PR-2291 --batch-size 200 --stop-above-decline 2%", target: "Card processor · live" },
  facts: [
    { label: "Will do", value: "Send 1,204 charges in 7 batches, about 5 minutes apart" },
    { label: "Why medium", value: "It charges real cards; it stops by itself if more than 2% of a batch fails" },
    { label: "Amount", value: "$312,480" },
  ],
};

const METRICS: Record<IncidentSampleStage, [string, string, string, string, number]> = {
  investigating: ["1,204", "$312,480", "386", "$0", 0],
  "awaiting-approval": ["1,204", "$312,480", "386", "$0", 0],
  mitigated: ["462", "$124K", "151", "$188K", 188],
  resolved: ["33", "$9K", "29", "$303K", 303],
};

function metrics(stage: IncidentSampleStage): IncidentMetric[] {
  const [notSent, atRisk, customers, recovered, value] = METRICS[stage];
  const untouched = stage === "investigating" || stage === "awaiting-approval";
  return [
    /* Before any charge goes out, the hints say what the number is, not the number again. */
    { id: "not-sent", label: "Charges not sent", value: notSent, hint: untouched ? "the whole run" : "of 1,204 in the run" },
    { id: "at-risk", label: "At risk", value: atRisk, hint: untouched ? undefined : "of $312,480" },
    { id: "customers", label: "Customers affected", value: customers, hint: untouched ? "all billed in the run" : "of 386 billed in the run" },
    {
      id: "recovered",
      label: "Recovered so far",
      value: recovered,
      /* Paused, the meter says so once: no separate hint. */
      meter: { value, max: 312, label: untouched ? "run paused" : "of $312K at risk" },
    },
  ];
}

const CUSTOMERS: [string, number, number][] = [
  ["Kestrel Freight", 42, 18_400],
  ["Harbor & Pine", 31, 12_960],
  ["Lumen Health", 28, 11_240],
  ["Orchid Labs", 22, 9_870],
  ["Bluefin Studio", 18, 7_310],
  ["Northgate Clinics", 15, 6_480],
  ["Copperleaf Co", 12, 4_950],
  ["Tidewater Supply", 9, 3_620],
];

const AFFECTED_STATUS: Record<IncidentSampleStage, IncidentAffectedStatus[]> = {
  investigating: Array(8).fill("not-sent"),
  "awaiting-approval": Array(8).fill("not-sent"),
  mitigated: ["recovered", "recovered", "retrying", "recovered", "retrying", "retrying", "not-sent", "not-sent"],
  resolved: ["recovered", "recovered", "recovered", "recovered", "declined", "recovered", "recovered", "recovered"],
};

function affected(stage: IncidentSampleStage): IncidentAffected[] {
  return CUSTOMERS.map(([customer, charges, amount], index) => ({
    id: `c-${index + 1}`,
    customer,
    charges,
    amount,
    status: AFFECTED_STATUS[stage][index],
  }));
}

/* All 386 customers billed in the run, by status, and the $312,480 the run was due to charge. */
const AFFECTED_TOTALS: Record<IncidentSampleStage, Record<IncidentAffectedStatus, number>> = {
  investigating: { "not-sent": 386, retrying: 0, recovered: 0, declined: 0 },
  "awaiting-approval": { "not-sent": 386, retrying: 0, recovered: 0, declined: 0 },
  mitigated: { "not-sent": 98, retrying: 53, recovered: 235, declined: 0 },
  resolved: { "not-sent": 0, retrying: 0, recovered: 357, declined: 29 },
};

function tasks(stage: IncidentSampleStage): IncidentTask[] {
  const resolved = stage === "resolved";
  return [
    { id: "t-alert", title: "Alert 14 days before a processor key expires", owner: MARCO, due: "Dec 4" },
    { id: "t-vault", title: "Move processor keys to the vault with auto-rotate", owner: MARCO, due: "Dec 11" },
    { id: "t-recon", title: "Re-run reconciliation for 30 Nov", owner: SAM, due: "Dec 1", done: resolved },
    { id: "t-declines", title: "Check the 33 declined charges by hand", owner: ALEX, due: "Dec 2" },
    { id: "t-postmortem", title: "Write the postmortem", owner: PRIYA, due: "Dec 2", done: resolved },
  ];
}

export const SAMPLE_INCIDENT_MEMBERS: CommentMember[] = [
  { ...PRIYA, role: "Billing on-call" },
  { ...MARCO, role: "Platform" },
  { ...SAM, role: "Finance ops" },
  { ...ALEX, role: "Billing ops lead" },
];

const COMMENTS: { stage: IncidentSampleStage; comment: ThreadComment }[] = [
  { stage: "investigating", comment: { id: "n-1", author: PRIYA, createdAt: "Nov 30, 02:31", body: "The processor dashboard says our API key expired at midnight UTC. @Marco Diaz can you rotate it?" } },
  { stage: "investigating", comment: { id: "n-2", author: MARCO, createdAt: "Nov 30, 02:53", body: "Rotated. New key ends K8M and is good for 12 months.", parentId: "n-1" } },
  { stage: "awaiting-approval", comment: { id: "n-3", author: SAM, createdAt: "Nov 30, 03:04", body: "Batches of 200 are fine for reconciliation. Please keep the run id on every charge." } },
  { stage: "resolved", comment: { id: "n-4", author: PRIYA, createdAt: "Nov 30, 05:21", body: "Resolved. Follow-ups are in Actions; postmortem draft by Wednesday." } },
];

const POSTMORTEM: IncidentPostmortem = {
  summary: "The nightly card run failed for 3 hours because the processor API key expired. A batched retry recovered 97% of the money at risk.",
  cause: "Processor API key ending 7Q2 expired at 00:00 UTC; nothing alerted before it did.",
  impact: "1,204 charges ($312K) late by up to 2h 12m; 33 cards declined on retry ($9K).",
  fix: "Key rotated at 02:52; retry in 7 batches of 200 from 03:10 to 04:26.",
};

const INCIDENT: IncidentInfo = {
  id: "INC-0412",
  runId: "PR-2291",
  title: "Payment run PR-2291 failed",
  severity: "sev1",
  status: "investigating",
  startedAt: at("02:14"),
  owner: PRIYA,
};

/** One stage of the sample story, ready to spread into the screen's props. */
export function incidentSample(stage: IncidentSampleStage) {
  const status = stage === "awaiting-approval" ? "investigating" : stage;
  return {
    incident: {
      ...INCIDENT,
      status,
      ...(reached("mitigated", stage) ? { mitigatedAt: at("03:10") } : {}),
      ...(stage === "resolved" ? { resolvedAt: at("05:20") } : {}),
    } satisfies IncidentInfo,
    metrics: metrics(stage),
    events: EVENTS.filter((entry) => reached(entry.stage, stage)).map((entry) => entry.event),
    proposal: reached("awaiting-approval", stage)
      ? ({ ...PROPOSAL, status: stage === "awaiting-approval" ? "pending" : "approved" } satisfies IncidentProposal)
      : null,
    affected: affected(stage),
    affectedTotal: 386,
    affectedTotals: { amount: 312_480, byStatus: AFFECTED_TOTALS[stage] },
    tasks: tasks(stage),
    comments: COMMENTS.filter((entry) => reached(entry.stage, stage)).map((entry) => entry.comment),
    members: SAMPLE_INCIDENT_MEMBERS,
    currentUserId: SAMPLE_INCIDENT_USER.id,
    postmortem: stage === "resolved" ? POSTMORTEM : null,
    now: Date.parse(NOW[stage]),
  };
}

/** The default sample: investigating, before the agent proposes the retry. */
export const SAMPLE_INCIDENT = incidentSample("investigating");
