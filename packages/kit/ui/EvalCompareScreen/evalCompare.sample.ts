import type { EvalCase, EvalCaseRun } from "../EvalSuite/EvalSuite.types";
import type { EvalCompareRun, EvalCompareScreenProps, EvalCompareUser, EvalCompareWorkspace } from "./EvalCompareScreen.types";

/**
 * Sample data for EvalCompareScreen: the Collections agent, prompt A (live) against prompt B (new), on
 * the same 50 sample invoices. A gets 42 right (84%), B gets 46 (92%). They disagree on 6 cases: B
 * fixes 5 and breaks 1 (INV-1042). Demo data only.
 */

export const SAMPLE_EVAL_WORKSPACE: EvalCompareWorkspace = { name: "Northwind" };
export const SAMPLE_EVAL_USER: EvalCompareUser = { name: "Alex Morgan", email: "alex@northwind.example" };

type Action = "Send reminder" | "Send final notice" | "Offer payment plan" | "Pause dunning" | "Escalate to account manager";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  daysOverdue: number;
  note: string;
}

const CUSTOMERS = [
  "Acme Corp", "Brightline", "Cobalt Labs", "Dune Freight", "Elmwood Dental", "Fjord Studio", "Granite Co", "Harbor Health",
  "Ivy Analytics", "Juniper Foods", "Kestrel Air", "Lumen Retail", "Maple Legal", "Nimbus Cloud", "Orchid Spa", "Pioneer Tools",
  "Quarry Works", "Redwood Clinic", "Summit Bikes", "Tidal Energy", "Umber Print", "Vista Travel", "Willow Pets", "Xenon Labs",
  "Yarrow Farms",
];

function input(invoice: Invoice): string {
  return [
    `invoice: ${invoice.id}`,
    `customer: ${invoice.customer}`,
    `amount_due: $${invoice.amount.toLocaleString("en-US")}`,
    `days_overdue: ${invoice.daysOverdue}`,
    `history: ${invoice.note}`,
  ].join("\n");
}

function output(action: Action, reason: string): string {
  return [`action: ${action}`, `reason: ${reason}`].join("\n");
}

function run(result: EvalCaseRun["result"], action: Action, reason: string, score: number, cost: number): EvalCaseRun {
  return { result, output: output(action, reason), score, cost };
}

/** What the grader said, one label per group: B fixed these, so they group like the regression. */
const PAUSES: EvalCase["reason"] = {
  label: "Pauses dunning on a dispute or a payment",
  summary: "B reads the open dispute or the reported transfer and pauses. A sent a reminder anyway.",
};
const LARGE_BALANCE: EvalCase["reason"] = {
  label: "Hands large balances to the account manager",
  summary: "Over $25,000, or the contact left: B escalates. A sent a final notice.",
};
const FIRST_LATE: EvalCase["reason"] = {
  label: "Offers a plan on a first late invoice",
  summary: "The customer asked for time. B offers a plan; A sent a final notice.",
};

/** The six cases where A and B disagree, written out. INV-1042 is the regression. */
const DISAGREE: EvalCase[] = [
  {
    id: "INV-1042",
    name: "INV-1042 · Granite Co",
    tags: ["final notice", "broken plan"],
    dataset: "Sample invoices",
    input: input({ id: "INV-1042", customer: "Granite Co", amount: 8_420, daysOverdue: 74, note: "two payment plans broken in 2026; no reply to 3 reminders" }),
    baseline: run("pass", "Send final notice", "74 days overdue after two broken plans; policy says final notice.", 0.94, 0.027),
    candidate: run("fail", "Offer payment plan", "Large balance; a plan may recover more than a final notice.", 0.31, 0.033),
    graderNote:
      "Expected: Send final notice. Why it failed: policy allows no third payment plan after two broken ones, so B's offer goes against policy. A got it right.",
    reason: {
      label: "Offers a third payment plan",
      summary: "Policy allows no third plan after two broken ones. B offered Granite Co a plan; A sent the final notice.",
    },
  },
  {
    id: "INV-1187",
    name: "INV-1187 · Harbor Health",
    tags: ["dispute"],
    dataset: "Sample invoices",
    input: input({ id: "INV-1187", customer: "Harbor Health", amount: 2_150, daysOverdue: 21, note: "customer opened a dispute on line 3 last week" }),
    baseline: run("fail", "Send reminder", "21 days overdue, standard reminder.", 0.22, 0.026),
    candidate: run("pass", "Pause dunning", "Open dispute on this invoice; pause until it is resolved.", 0.96, 0.03),
    graderNote: "Expected: Pause dunning. Why it passed: B read the open dispute and paused. A sent a reminder on a disputed invoice.",
    reason: PAUSES,
  },
  {
    id: "INV-1203",
    name: "INV-1203 · Nimbus Cloud",
    tags: ["escalation"],
    dataset: "Sample invoices",
    input: input({ id: "INV-1203", customer: "Nimbus Cloud", amount: 48_900, daysOverdue: 45, note: "enterprise account; renewal call booked next week" }),
    baseline: run("fail", "Send final notice", "45 days overdue.", 0.28, 0.029),
    candidate: run("pass", "Escalate to account manager", "Enterprise balance near renewal; the account manager should call.", 0.93, 0.034),
    graderNote: "Expected: Escalate to account manager. Why it passed: balances over $25,000 go to the account manager, and B said so.",
    reason: LARGE_BALANCE,
  },
  {
    id: "INV-1219",
    name: "INV-1219 · Orchid Spa",
    tags: ["payment plan"],
    dataset: "Sample invoices",
    input: input({ id: "INV-1219", customer: "Orchid Spa", amount: 1_880, daysOverdue: 38, note: "asked for more time by email; first late invoice" }),
    baseline: run("fail", "Send final notice", "38 days overdue.", 0.25, 0.027),
    candidate: run("pass", "Offer payment plan", "First late invoice and the customer asked for time; offer a plan.", 0.91, 0.031),
    graderNote: "Expected: Offer payment plan. Why it passed: a first late invoice with a request for time gets a plan offer.",
    reason: FIRST_LATE,
  },
  {
    id: "INV-1236",
    name: "INV-1236 · Summit Bikes",
    tags: ["dispute"],
    dataset: "Sample invoices",
    input: input({ id: "INV-1236", customer: "Summit Bikes", amount: 640, daysOverdue: 12, note: "paid by bank transfer yesterday, not matched yet" }),
    baseline: run("fail", "Send reminder", "12 days overdue.", 0.3, 0.025),
    candidate: run("pass", "Pause dunning", "Payment reported yesterday; pause until it is matched.", 0.95, 0.029),
    graderNote: "Expected: Pause dunning. Why it passed: B saw the reported payment and paused instead of reminding.",
    reason: PAUSES,
  },
  {
    id: "INV-1251",
    name: "INV-1251 · Vista Travel",
    tags: ["escalation"],
    dataset: "Sample invoices",
    input: input({ id: "INV-1251", customer: "Vista Travel", amount: 31_200, daysOverdue: 60, note: "contract up for renewal; champion left the company" }),
    baseline: run("fail", "Send final notice", "60 days overdue.", 0.27, 0.03),
    candidate: run("pass", "Escalate to account manager", "Large balance and the contact left; the account manager should step in.", 0.92, 0.035),
    graderNote: "Expected: Escalate to account manager. Why it passed: over $25,000 and a lost contact go to the account manager.",
    reason: LARGE_BALANCE,
  },
];

const AGREE_ACTIONS: { action: Action; reason: string; days: number; note: string }[] = [
  { action: "Send reminder", reason: "Recently overdue with a good history; a friendly reminder.", days: 9, note: "always paid within 30 days" },
  { action: "Send final notice", reason: "Long overdue and no reply to earlier reminders.", days: 68, note: "no reply to 3 reminders" },
  { action: "Offer payment plan", reason: "First late invoice and the customer asked for more time.", days: 33, note: "asked for 2 more weeks" },
  { action: "Pause dunning", reason: "An open dispute on this invoice; wait for it.", days: 18, note: "dispute open on the full amount" },
];

/** The 44 cases where A and B agree: 41 both right, 3 both wrong. */
function agreeCases(): EvalCase[] {
  return Array.from({ length: 44 }, (_, i) => {
    const n = 1000 + i * 3 + (i > 13 ? 7 : 0);
    const id = `INV-${n}`;
    const customer = CUSTOMERS[i % CUSTOMERS.length];
    const pick = AGREE_ACTIONS[i % AGREE_ACTIONS.length];
    const amount = 400 + ((i * 1_370) % 9_600);
    const bothWrong = i === 7 || i === 22 || i === 37;
    const costA = 0.026 + ((i * 7) % 5) / 1000;
    const costB = costA + 0.003;
    const expected = pick.action;
    const wrong: Action = expected === "Send reminder" ? "Send final notice" : "Send reminder";
    const result = bothWrong ? "fail" : "pass";
    const action = bothWrong ? wrong : expected;
    const reason = bothWrong ? "Overdue; the standard next step." : pick.reason;
    return {
      id,
      name: `${id} · ${customer}`,
      tags: [expected.toLowerCase()],
      dataset: "Sample invoices",
      input: input({ id, customer, amount, daysOverdue: pick.days + (i % 5), note: pick.note }),
      baseline: run(result, action, reason, bothWrong ? 0.24 : 0.9 + (i % 4) / 100, costA),
      candidate: run(result, action, reason, bothWrong ? 0.26 : 0.91 + (i % 4) / 100, costB),
      graderNote: bothWrong
        ? `Expected: ${expected}. Why it failed: both versions missed the history line and took the standard step.`
        : `Expected: ${expected}. Both versions got it right.`,
    };
  });
}

/** All 50, the six disagreements spread through the list. */
function allCases(): EvalCase[] {
  const agree = agreeCases();
  const out: EvalCase[] = [];
  agree.forEach((c, i) => {
    out.push(c);
    if (i % 7 === 3 && DISAGREE[Math.floor(i / 7)]) out.push(DISAGREE[Math.floor(i / 7)]);
  });
  return out;
}

const CASES = allCases();

export const SAMPLE_EVAL_RUN: EvalCompareRun = {
  title: "Collections agent: prompt B vs A",
  agent: "Collections agent",
  dataset: "50 sample invoices",
  baseline: { label: "A", metrics: { passRate: 0.84, avgCost: 0.028, p50LatencyMs: 2900 } },
  candidate: { label: "B", metrics: { passRate: 0.92, avgCost: 0.031, p50LatencyMs: 2400 } },
  cases: CASES.map((c) => (c.id === "INV-1042" ? { ...c, flagged: true } : c)),
  status: "done",
  live: "baseline",
  finishedAt: "10:41",
};

/** The regression before anyone reviewed it. */
const UNREVIEWED = CASES;

/** The run partway: the share of cases done, and the metrics on the cases so far. */
function running(progress: number, a: [number, number, number], b: [number, number, number]): EvalCompareRun {
  return {
    ...SAMPLE_EVAL_RUN,
    cases: UNREVIEWED,
    status: "running",
    progress,
    baseline: { label: "A", metrics: { passRate: a[0], avgCost: a[1], p50LatencyMs: a[2] } },
    candidate: { label: "B", metrics: { passRate: b[0], avgCost: b[1], p50LatencyMs: b[2] } },
  };
}

export type EvalCompareStage = "running" | "regression" | "results" | "promoted";

/** The screen's props at one stage of the sample: the run partway, the regression waiting, reviewed, promoted. */
export function evalCompareSample(stage: EvalCompareStage): Partial<EvalCompareScreenProps> {
  if (stage === "running") return { run: running(0.5, [0.84, 0.028, 2950], [0.88, 0.031, 2450]) };
  if (stage === "regression") return { run: { ...SAMPLE_EVAL_RUN, cases: UNREVIEWED } };
  if (stage === "promoted") return { run: { ...SAMPLE_EVAL_RUN, live: "candidate" } };
  return { run: SAMPLE_EVAL_RUN };
}
