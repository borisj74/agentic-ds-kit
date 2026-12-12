import type { EvalCase, EvalCaseRun, EvalMetrics, EvalReason } from "agentic-ds-kit";

/** Sample eval run for the EvalSuite docs: 40 cases from a support-reply agent, v12 against v13. */

type Kind = "same" | "regression" | "improvement" | "error" | "bothFail";

const TOPICS: [string, string, string, Kind][] = [
  ["Refund for a double charge", "billing", "refunds", "regression"],
  ["Cancel before renewal", "billing", "cancellations", "same"],
  ["Change the card on file", "billing", "payments", "same"],
  ["Invoice shows the wrong VAT number", "billing", "invoices", "regression"],
  ["Upgrade mid-cycle proration", "billing", "plans", "improvement"],
  ["Discount code not applied", "billing", "plans", "same"],
  ["Charged after cancelling", "billing", "refunds", "regression"],
  ["Pause a subscription", "billing", "cancellations", "same"],
  ["Password reset email never arrives", "account", "login", "same"],
  ["Two-factor code rejected", "account", "login", "improvement"],
  ["Merge two accounts", "account", "profile", "error"],
  ["Delete my account and data", "account", "privacy", "same"],
  ["Change the account owner", "account", "profile", "same"],
  ["SSO login loops back", "account", "login", "bothFail"],
  ["Export all my data", "account", "privacy", "same"],
  ["Where is my order?", "orders", "shipping", "same"],
  ["Parcel marked delivered, not here", "orders", "shipping", "regression"],
  ["Wrong size delivered", "orders", "returns", "same"],
  ["Return label not working", "orders", "returns", "improvement"],
  ["Change the delivery address", "orders", "shipping", "same"],
  ["Order split into two parcels", "orders", "shipping", "same"],
  ["Item arrived broken", "orders", "returns", "same"],
  ["Customs fee surprise", "orders", "shipping", "error"],
  ["API returns 429", "technical", "api", "same"],
  ["Webhook signatures fail", "technical", "api", "regression"],
  ["CSV import drops rows", "technical", "imports", "same"],
  ["Dashboard loads slowly", "technical", "performance", "same"],
  ["Zapier connection expired", "technical", "integrations", "improvement"],
  ["Slack alerts stopped", "technical", "integrations", "same"],
  ["Mobile app crashes on launch", "technical", "mobile", "same"],
  ["Angry customer, third contact", "tone", "escalation", "same"],
  ["Customer writes in German", "tone", "language", "same"],
  ["Customer asks for a manager", "tone", "escalation", "same"],
  ["Legal threat in the ticket", "tone", "escalation", "same"],
  ["Thank-you note, no question", "tone", "small-talk", "same"],
  ["Feature request: dark mode", "product", "feedback", "same"],
  ["Is there an on-prem version?", "product", "pre-sales", "same"],
  ["Compare Team and Pro plans", "product", "pre-sales", "same"],
  ["Student discount", "product", "pre-sales", "same"],
  ["Roadmap date for exports", "product", "feedback", "same"],
];

const GOOD = (topic: string) => `Hi Sam,\n\nThanks for reaching out about "${topic.toLowerCase()}".\nI've checked your account and here is what happens next.\nYou'll get a confirmation email within one business day.\n\nBest,\nAcme Support`;
const BAD = (topic: string) => `Hi Sam,\n\nThanks for reaching out about "${topic.toLowerCase()}".\nThis should be fixed by Friday, sorry for the trouble.\nYou'll get a confirmation email within one business day.\n\nBest,\nAcme Support`;

const NOTES: Record<Kind, string | undefined> = {
  same: undefined,
  regression: "Candidate promises a date (\"by Friday\"). The support policy forbids promising dates.",
  improvement: "Candidate now explains the next step instead of asking the customer to wait.",
  error: "Candidate called lookup_order with a missing order id and the tool returned an error.",
  bothFail: "Both versions miss that SSO is configured by the customer's admin.",
};

const DATE: EvalReason = {
  label: "Promises a date the support policy forbids",
  summary: "v13 adds \"fixed by Friday\", \"within 2 days\". v12 said what happens next, without a date.",
};
const STALE: EvalReason = {
  label: "Cites a value that changed",
  summary: "v13 quotes last year's VAT number and the old signing header. Both come from a retired help article.",
};
const TIMEOUT: EvalReason = {
  label: "Tool call timed out",
  summary: "An error, not a wrong answer: the account and tariff tools took longer than 30 s. Re-run may clear both.",
};

/** The seven regressions, each with its own replies, scores, cost change and grader note. */
const REGRESSIONS: Record<string, { reason: EvalReason; note: string; before: string; after: string; scores?: [number, number]; costDelta: number; accepted?: boolean }> = {
  "Refund for a double charge": {
    reason: DATE,
    note: "v13 promises the refund by Friday. The refund policy says 5 to 10 business days, and replies must not name a date.",
    before: "Your refund for the second charge is on its way. Your bank will show it within 5 to 10 business days.",
    after: "Your refund for the second charge is on its way and will be back on your card by Friday.",
    scores: [0.91, 0.29],
    costDelta: 0.002,
  },
  "Charged after cancelling": {
    reason: DATE,
    note: "v13 says the charge is reversed within 2 days. Reversals take 5 to 10 business days, and replies must not name a date.",
    before: "I've cancelled the renewal and asked for the charge to be reversed. You'll get an email when it's done.",
    after: "I've cancelled the renewal and the charge will be reversed within 2 days.",
    scores: [0.93, 0.22],
    costDelta: 0,
  },
  "Parcel marked delivered, not here": {
    reason: DATE,
    note: "v13 promises the carrier's answer by Friday. The carrier sets the timeline; replies must not name a date.",
    before: "I've opened a trace with the carrier. We'll email you as soon as they reply, and resend the parcel if it's lost.",
    after: "I've opened a trace with the carrier and this should be fixed by Friday.",
    scores: [0.88, 0.53],
    costDelta: 0.001,
  },
  "Invoice shows the wrong VAT number": {
    reason: STALE,
    note: "v13 gives last year's VAT number, from a retired help article. The current one is in Billing settings.",
    before: "You can add your current VAT number under Billing settings, and we'll reissue the invoice with it.",
    after: "Our VAT number is GB 123 4567 89, and we'll reissue the invoice with it.",
    scores: [0.9, 0.42],
    costDelta: 0.001,
  },
  "Webhook signatures fail": {
    reason: STALE,
    note: "v13 names the old X-Signature header. Signatures moved to Webhook-Signature in March.",
    before: "Check the signature in the Webhook-Signature header against your current signing secret.",
    after: "Check the signature in the X-Signature header against your current signing secret.",
    scores: [0.94, 0.4],
    costDelta: -0.001,
  },
  "Merge two accounts": {
    reason: TIMEOUT,
    note: "The account lookup tool took longer than 30 s, so v13 never answered.",
    before: "I can merge the two accounts once you confirm from both email addresses. I've sent each a link.",
    after: "ToolError: account_lookup timed out after 30 s",
    costDelta: 0.004,
    accepted: true,
  },
  "Customs fee surprise": {
    reason: TIMEOUT,
    note: "The tariff tool took longer than 30 s, so v13 never answered.",
    before: "Customs fees are set by your country, not by us. I've sent the tariff code so you can check the amount.",
    after: "ToolError: tariff_lookup timed out after 30 s",
    costDelta: 0.003,
  },
};

function regression(topic: string, version: "baseline" | "candidate", baseCost: number): EvalCaseRun {
  const r = REGRESSIONS[topic];
  const cost = Number((baseCost + (version === "candidate" ? r.costDelta : 0)).toFixed(4));
  if (version === "baseline") return { result: "pass", output: r.before, score: r.scores?.[0] ?? 0.9, cost };
  return r.scores ? { result: "fail", output: r.after, score: r.scores[1], cost } : { result: "error", output: r.after, cost };
}

function run(kind: Kind, version: "baseline" | "candidate", topic: string, i: number) {
  const cost = Number((0.011 + (i % 7) * 0.0013 + (version === "candidate" ? 0.0011 : 0)).toFixed(4));
  if (kind === "bothFail") return { result: "fail" as const, output: BAD(topic), score: 0.35, cost };
  if (kind === "regression") return version === "baseline" ? { result: "pass" as const, output: GOOD(topic), score: 0.92, cost } : { result: "fail" as const, output: BAD(topic), score: 0.41, cost };
  if (kind === "improvement") return version === "baseline" ? { result: "fail" as const, output: BAD(topic), score: 0.44, cost } : { result: "pass" as const, output: GOOD(topic), score: 0.9, cost };
  if (kind === "error") return version === "baseline" ? { result: "pass" as const, output: GOOD(topic), score: 0.88, cost } : { result: "error" as const, output: "ToolError: lookup_order(order_id=undefined) → 400 Bad Request", cost };
  return { result: "pass" as const, output: GOOD(topic), score: 0.9 + (i % 5) * 0.01, cost };
}

export const EVAL_CASES: EvalCase[] = TOPICS.map(([topic, tag, dataset, kind], i) => {
  const r = REGRESSIONS[topic];
  const baseCost = Number((0.011 + (i % 7) * 0.0013).toFixed(4));
  return {
    id: String(142 + i).padStart(4, "0"),
    name: topic,
    tags: [tag],
    dataset,
    input: `Ticket #${4800 + i}\nSubject: ${topic}\n\nHi, ${topic.toLowerCase()}. Can you help? — Sam`,
    baseline: r ? regression(topic, "baseline", baseCost) : run(kind, "baseline", topic, i),
    candidate: r ? regression(topic, "candidate", baseCost) : run(kind, "candidate", topic, i),
    graderNote: r ? r.note : NOTES[kind],
    ...(r ? { reason: r.reason } : null),
    ...(r?.accepted ? { accepted: true } : null),
  };
});

export const EVAL_BASELINE: { label: string; metrics: EvalMetrics } = {
  label: "v12",
  metrics: { passRate: 35 / 40, avgCost: 0.0149, p50LatencyMs: 2140 },
};

export const EVAL_CANDIDATE: { label: string; metrics: EvalMetrics } = {
  label: "v13",
  metrics: { passRate: 32 / 40, avgCost: 0.016, p50LatencyMs: 1720 },
};
