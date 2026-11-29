import type {
  AgentPlanStep,
  AgentTreeNode,
  ChangeItem,
  ChangeReviewComment,
  ChangeReviewFile,
  ChatMessage,
  DoneCriterion,
  InvoiceLine,
  RunDetailRun,
  RunDetailStep,
  RunHandoff,
  RunHandoffsAgent,
  RunHandoffsRun,
  PlanReviewScreenPlan,
  ProgressStepsItem,
  TraceSpan,
} from "agentic-ds-kit";

/**
 * One story for the "Ship the billing fix" showcase: the same workspace, people, run, invoice and
 * numbers on every step. Invoice totals rounded every line and then added them up, so INV-1842
 * billed Globex one cent too much. The agents trace it, fix it, test it, deploy a preview, and a
 * person approves, reviews and merges it.
 */

export const WORKSPACE = { name: "Northwind" };
export const USER = { id: "alex", name: "Alex Morgan", email: "alex@northwind.example", initials: "AM" };
export const REVIEWER = { id: "priya", name: "Priya Shah", initials: "PS" };
export const AGENT_PERSON = { id: "coder", name: "Coder", initials: "CO" };

export const RUN = {
  title: "Ship the billing fix",
  id: "run_8f2c",
  repo: "northwind/billing",
  branch: "agent/invoice-rounding",
  base: "main",
  pr: 482,
  prTitle: "Round invoice totals once, not per line",
  previewUrl: "https://billing-git-agent-invoice-rounding-northwind.vercel.app",
  tests: 214,
  startedAt: "14:02",
};

/** The invoice the bug was found on, as the staging preview now renders it. */
export const INVOICE = {
  number: "INV-1842",
  customer: "Globex Corporation · 44 Harbour Row, Bristol",
  issuer: "Northwind Billing Ltd · example issuer",
  issuedOn: "1 Dec 2026",
  dueOn: "15 Dec 2026",
  period: "1–30 Nov 2026",
  before: "$807.83",
  after: "$807.82",
  lines: [
    { id: "seats", description: "Pro plan seats", quantity: 12, unitPrice: "$24.00", amount: "$288.00" },
    { id: "api", description: "API requests (per 1k)", quantity: 41.25, unitPrice: "$12.50", amount: "$515.625" },
    { id: "storage", description: "Storage, GB-month", quantity: 182.5, unitPrice: "$0.023", amount: "$4.1975" },
  ] satisfies InvoiceLine[],
  subtotal: "$807.8225",
};

/** Agents on the run, one lane each. Same names in the plan, the run and the review. */
export const AGENTS: RunHandoffsAgent[] = [
  { id: "you", name: "You", role: "Owner", person: { initials: USER.initials } },
  { id: "planner", name: "Planner", role: "Splits the work", icon: "ListTree" },
  { id: "researcher", name: "Researcher", role: "Finds causes", icon: "Search" },
  { id: "coder", name: "Coder", role: "Writes code", icon: "Code" },
  { id: "tester", name: "Tester", role: "Runs the tests", icon: "FlaskConical" },
  { id: "writer", name: "Writer", role: "Docs & changelog", icon: "PenLine" },
  { id: "vercel", name: "Vercel", role: "Deploys", icon: "Rocket" },
];

/* ── Step 1 · Plan review ─────────────────────────────────────────────────── */

export const PLAN_STEPS: AgentPlanStep[] = [
  {
    id: "p1",
    label: "Trace why INV-1842 is one cent high",
    tool: "search_files",
    target: "src/invoices/**",
    risk: "low",
    why: "Find where the extra cent comes from before changing code",
  },
  {
    id: "p2",
    label: "Round once per invoice, not per line",
    tool: "edit_file",
    target: "src/invoices/totals.ts",
    risk: "medium",
    why: "Rounding every line adds up to a cent of drift on long invoices",
  },
  {
    id: "p3",
    label: `Run all ${RUN.tests} billing tests`,
    tool: "run_tests",
    target: "npm test",
    risk: "low",
    why: "Shows totals still match before anything is deployed",
  },
  {
    id: "p4",
    label: "Draft the changelog entry",
    tool: "Writer",
    target: "CHANGELOG.md",
    risk: "low",
    why: "Customers who saw a wrong total need to know it is fixed",
  },
  {
    id: "p5",
    label: `Deploy a preview and regenerate ${INVOICE.number}`,
    tool: "deploy",
    target: "Vercel preview",
    risk: "medium",
    needsApproval: true,
    why: "Check the fixed total on a real invoice before anyone merges",
  },
  {
    id: "p6",
    label: "Open the pull request",
    tool: "open_pr",
    target: RUN.repo,
    risk: "low",
    needsApproval: true,
    why: "A person reviews the code before it ships",
  },
];

export const PLAN_CHANGES: ChangeItem[] = [
  { id: "drift", label: "Invoices off by a cent, November", before: "1,284", after: "0", delta: "−1,284", direction: "down", sentiment: "good", why: "Regenerated after the deploy" },
  { id: "inv", label: `${INVOICE.number} total`, before: INVOICE.before, after: INVOICE.after, delta: "−$0.01", direction: "down", sentiment: "good", why: "Globex Corporation" },
  { id: "files", label: `Files in ${RUN.repo}`, before: "0", after: "3", delta: "+3", direction: "up", sentiment: "neutral", why: "totals.ts, totals.test.ts, CHANGELOG.md" },
];

/** The plan as PlanReviewScreen takes it: the same steps and changes, with the estimate and owner. */
export const PLAN: PlanReviewScreenPlan = {
  title: RUN.title,
  question: `Run this plan to fix ${INVOICE.number}?`,
  planTitle: RUN.prTitle,
  agent: "Planner",
  target: RUN.repo,
  owner: { name: USER.name },
  proposedAt: RUN.startedAt,
  estimate: { time: "4 min", cost: "~$0.80" },
  steps: PLAN_STEPS,
  changes: PLAN_CHANGES,
};

/* ── Step 2 · Run in progress ─────────────────────────────────────────────── */

export const RUN_DETAIL: RunDetailRun = {
  name: RUN.title,
  meta: `claude-code · ${RUN.repo}`,
  tag: RUN.branch,
  status: "running",
  headline: "Rerunning the billing tests",
  headlineNote: "step 6",
  elapsed: "04:02",
  cost: "$0.41",
  axis: ["0:00", "2:00", "4:02"],
};

export const RUN_TREE: AgentTreeNode = {
  id: "planner",
  name: "Planner",
  status: "running",
  elapsed: "4m 02s",
  children: [
    { id: "researcher", name: "Researcher", status: "done", elapsed: "1m 14s", cost: 0.08 },
    { id: "coder", name: "Coder", status: "done", elapsed: "2m 05s", cost: 0.19 },
    { id: "tester", name: "Tester", status: "running", elapsed: "59s", cost: 0.06 },
    { id: "writer", name: "Writer", status: "done", elapsed: "48s", cost: 0.04 },
  ],
};

export const RUN_STEPS: RunDetailStep[] = [
  {
    id: "s1",
    agentId: "researcher",
    tool: "search_files",
    label: "Find where totals round",
    status: "done",
    target: "“Math.round” · 4 matches",
    duration: "1.2s",
    tokens: "2.4k",
    cost: "$0.01",
    started: "0:04",
    args: { query: "Math.round", glob: "src/invoices/**/*.ts" },
    result: ["src/invoices/totals.ts:18", "src/invoices/totals.ts:31", "src/invoices/line.ts:9", "src/invoices/tax.ts:22"],
    resultMeta: "4 matches",
  },
  {
    id: "s2",
    agentId: "researcher",
    tool: "read_file",
    label: "Read the totals module",
    status: "done",
    target: "src/invoices/totals.ts · 64 lines",
    duration: "0.5s",
    tokens: "3.1k",
    cost: "$0.02",
    started: "0:09",
    args: { path: "src/invoices/totals.ts" },
    result: ["Rounds each line to the cent, then sums", `${INVOICE.number}: $515.625 → $515.63 and $4.1975 → $4.20`],
  },
  {
    id: "s3",
    agentId: "coder",
    tool: "edit_file",
    label: "Round once per invoice",
    status: "done",
    target: "src/invoices/totals.ts · +9 −6",
    duration: "41s",
    tokens: "8.6k",
    cost: "$0.11",
    started: "1:20",
    args: { path: "src/invoices/totals.ts", edits: 2 },
    result: ["+9 −6", "2 edits applied"],
  },
  {
    id: "s4",
    agentId: "tester",
    tool: "run_tests",
    label: "Run the billing tests",
    status: "failed",
    target: "npm test -- invoices",
    duration: "41s",
    tokens: "1.8k",
    cost: "$0.02",
    started: "2:02",
    args: { command: "npm test -- invoices" },
    error: [`2 of ${RUN.tests} tests failed`, "totals › rounds every line: expected 807.83, got 807.82", "exit code 1"],
  },
  {
    id: "s5",
    agentId: "coder",
    tool: "edit_file",
    label: "Update the 2 old tests",
    status: "done",
    target: "test/invoices/totals.test.ts · +4 −4",
    duration: "43s",
    tokens: "3.9k",
    cost: "$0.05",
    started: "2:44",
    args: { path: "test/invoices/totals.test.ts", edits: 2 },
    result: ["The 2 tests now expect one rounding per invoice"],
  },
  {
    id: "s6",
    agentId: "tester",
    tool: "run_tests",
    label: "Rerun the billing tests",
    status: "running",
    target: "npm test -- invoices",
    timer: "0:18",
    started: "3:44",
    args: { command: "npm test -- invoices" },
  },
  { id: "s7", agentId: "planner", tool: "deploy", label: "Deploy a preview (needs your OK)", status: "pending" },
  { id: "s8", agentId: "coder", tool: "open_pr", label: "Open the pull request", status: "pending" },
];

export const RUN_TRACE: TraceSpan[] = [
  { id: "t1", label: "Trace the cause", kind: "model", startMs: 0, endMs: 74_000, cost: 0.08 },
  { id: "t2", label: "Fix the rounding", kind: "model", startMs: 74_000, endMs: 122_000, cost: 0.11 },
  { id: "t3", label: "Run the tests", kind: "tool", startMs: 122_000, endMs: 163_000, cost: 0.02, failed: true },
  { id: "t4", label: "Update the tests", kind: "model", startMs: 163_000, endMs: 206_000, cost: 0.05 },
  { id: "t5", label: "Rerun the tests", kind: "tool", startMs: 224_000 },
];

export const RUN_MESSAGES: ChatMessage[] = [
  { id: "m1", role: "user", content: "Will this change any invoice that's already been paid?" },
  {
    id: "m2",
    role: "assistant",
    content: "No. Only invoices issued after the deploy round once. Paid invoices keep their totals; I'll list the 1,284 open ones that move by a cent.",
  },
];

/* ── Step 3 · Approval required ───────────────────────────────────────────── */

export const HANDOFF_RUN: RunHandoffsRun = {
  title: RUN.title,
  status: "waiting",
  tasks: [
    { id: "start", agentId: "you", title: "Run start", kind: "start", status: "done", next: ["split"] },
    {
      id: "split",
      agentId: "planner",
      title: "Split into tasks",
      status: "done",
      duration: "14s",
      description: "Cause, code, tests and changelog.",
      next: ["trace", "draft"],
    },
    {
      id: "trace",
      agentId: "researcher",
      title: "Trace the rounding bug",
      status: "done",
      duration: "1m 14s",
      description: `Totals round every line, then add them up: ${INVOICE.number} is one cent high.`,
      next: ["fix"],
    },
    {
      id: "draft",
      agentId: "writer",
      title: "Draft the changelog",
      status: "done",
      duration: "48s",
      description: "One entry under Fixed: invoice totals round once, not per line.",
      next: ["gate"],
    },
    {
      id: "fix",
      agentId: "coder",
      title: "Fix invoice rounding",
      status: "done",
      duration: "41s",
      description: "Rounds once per invoice instead of per line. 3 files changed.",
      next: ["suite"],
    },
    {
      id: "suite",
      agentId: "tester",
      title: "Run the billing tests",
      status: "failed",
      duration: "41s",
      description: "2 tests still expect per-line rounding.",
      next: ["update"],
    },
    {
      id: "update",
      agentId: "coder",
      title: "Update the old tests",
      status: "done",
      duration: "43s",
      description: "The 2 tests now expect one rounding per invoice.",
      next: ["rerun"],
    },
    {
      id: "rerun",
      agentId: "tester",
      title: "Rerun the tests",
      status: "done",
      duration: "1m 02s",
      description: `All ${RUN.tests} tests pass.`,
      next: ["gate"],
    },
    {
      id: "gate",
      agentId: "you",
      title: "Approve deploy",
      kind: "gate",
      status: "waiting",
      description: `Deploy a preview of ${RUN.branch} and regenerate ${INVOICE.number} on staging.`,
      next: ["deploy"],
    },
    { id: "deploy", agentId: "vercel", title: "Deploy the preview", status: "pending", next: ["end"] },
    { id: "end", agentId: "you", title: "Run end", kind: "end", status: "pending" },
  ],
};

export const HANDOFFS: RunHandoff[] = [
  { id: "h9", from: "tester", to: "you", what: "Approve deploy", state: "needs-you", at: "14:07:16", taskIds: ["rerun", "gate"] },
  { id: "h8", from: "writer", to: "you", what: "Changelog draft", state: "waiting", at: "14:07:16", taskIds: ["draft"] },
  { id: "h7", from: "coder", to: "tester", what: "Patch v2", state: "handed-over", at: "14:06:14", taskIds: ["update", "rerun"] },
  { id: "h6", from: "tester", to: "coder", what: "2 failing tests", state: "handed-over", at: "14:05:31", taskIds: ["suite", "update"] },
  { id: "h5", from: "coder", to: "tester", what: "Patch", state: "failed", at: "14:05:02", taskIds: ["fix", "suite"] },
  { id: "h4", from: "researcher", to: "coder", what: "Root cause", state: "handed-over", at: "14:03:40", taskIds: ["trace", "fix"] },
  { id: "h3", from: "planner", to: "writer", what: "2 tasks", state: "handed-over", at: "14:02:26", taskIds: ["split", "draft"] },
  { id: "h2", from: "planner", to: "researcher", what: "2 tasks", state: "handed-over", at: "14:02:26", taskIds: ["split", "trace"] },
  { id: "h1", from: "you", to: "planner", what: "The request", state: "handed-over", at: "14:02:12", taskIds: ["start", "split"] },
];

/* ── Step 4 · Review deployment ───────────────────────────────────────────── */

export const DEPLOY_CHECKS: DoneCriterion[] = [
  {
    id: "d1",
    text: `${INVOICE.number} totals ${INVOICE.after}, rounded once`,
    status: "met",
    evidence: { note: "Regenerated on the preview at 14:09", href: RUN.previewUrl, hrefLabel: "Open the preview" },
  },
  {
    id: "d2",
    text: `All ${RUN.tests} billing tests pass`,
    status: "met",
    evidence: { output: `✓ ${RUN.tests} passed · 0 failed · 38.2s`, outputLabel: "npm test -- invoices" },
  },
  {
    id: "d3",
    text: "Paid invoices keep their totals",
    status: "met",
    evidence: { note: "0 of 9,412 paid invoices changed on the preview database" },
  },
  {
    id: "d4",
    text: "Preview deploy is healthy",
    status: "met",
    evidence: { note: "Build 48s · 0 errors in the first 5 minutes", href: RUN.previewUrl, hrefLabel: "Deployment" },
  },
];

export const DEPLOY_CHANGES: ChangeItem[] = [
  { id: "inv", label: `${INVOICE.number} total`, before: INVOICE.before, after: INVOICE.after, delta: "−$0.01", direction: "down", sentiment: "good", why: "One rounding per invoice" },
  { id: "drift", label: "Open invoices off by a cent", before: "1,284", after: "0", delta: "−1,284", direction: "down", sentiment: "good" },
  { id: "tests", label: "Billing tests passing", before: `${RUN.tests - 2}`, after: `${RUN.tests}`, delta: "+2", direction: "up", sentiment: "good" },
];

/* ── Step 5 · Change review ───────────────────────────────────────────────── */

export const CHANGE_FILES: ChangeReviewFile[] = [
  {
    id: "totals",
    path: "src/invoices/totals.ts",
    kind: "modified",
    hunkHeader: "@@ -14,12 +14,15 @@ invoiceTotal",
    lines: [
      { type: "context", text: 'import { toCents, fromCents } from "./money";', oldNo: 14, newNo: 14 },
      { type: "context", text: "", oldNo: 15, newNo: 15 },
      { type: "context", text: "export function invoiceTotal(lines: InvoiceLine[]): number {", oldNo: 16, newNo: 16 },
      { type: "remove", text: "  const rounded = lines.map((line) => Math.round(line.amount * 100) / 100);", oldNo: 17 },
      { type: "remove", text: "  return rounded.reduce((sum, amount) => sum + amount, 0);", oldNo: 18 },
      { type: "add", text: "  // Sum the exact amounts, then round once: per-line rounding drifts", newNo: 17 },
      { type: "add", text: "  // by up to half a cent a line (INV-1842 billed $807.83, not $807.82).", newNo: 18 },
      { type: "add", text: "  const exact = lines.reduce((sum, line) => sum + toCents(line.amount), 0);", newNo: 19 },
      { type: "add", text: "  return fromCents(Math.round(exact));", newNo: 20 },
      { type: "context", text: "}", oldNo: 19, newNo: 21 },
      { type: "context", text: "", oldNo: 20, newNo: 22 },
      { type: "context", text: "export function lineAmount(line: InvoiceLine): number {", oldNo: 21, newNo: 23 },
      { type: "remove", text: "  return Math.round(line.quantity * line.unitPrice * 100) / 100;", oldNo: 22 },
      { type: "add", text: "  // Exact: rounding happens once, in invoiceTotal.", newNo: 24 },
      { type: "add", text: "  return line.quantity * line.unitPrice;", newNo: 25 },
      { type: "context", text: "}", oldNo: 23, newNo: 26 },
    ],
  },
  {
    id: "tests",
    path: "test/invoices/totals.test.ts",
    kind: "modified",
    hunkHeader: "@@ -40,8 +40,8 @@ invoiceTotal",
    lines: [
      { type: "context", text: `it("totals ${INVOICE.number}", () => {`, oldNo: 40, newNo: 40 },
      { type: "context", text: "  const total = invoiceTotal(fixtures.inv1842.lines);", oldNo: 41, newNo: 41 },
      { type: "remove", text: "  expect(total).toBe(807.83);", oldNo: 42 },
      { type: "add", text: "  expect(total).toBe(807.82);", newNo: 42 },
      { type: "context", text: "});", oldNo: 43, newNo: 43 },
      { type: "context", text: "", oldNo: 44, newNo: 44 },
      { type: "remove", text: 'it("rounds every line", () => {', oldNo: 45 },
      { type: "add", text: 'it("rounds once per invoice", () => {', newNo: 45 },
      { type: "context", text: "  expect(invoiceTotal([half, half, half])).toBe(0.02);", oldNo: 46, newNo: 46 },
    ],
  },
  {
    id: "changelog",
    path: "CHANGELOG.md",
    kind: "modified",
    hunkHeader: "@@ -1,4 +1,8 @@",
    lines: [
      { type: "context", text: "# Changelog", oldNo: 1, newNo: 1 },
      { type: "context", text: "", oldNo: 2, newNo: 2 },
      { type: "add", text: "## Unreleased", newNo: 3 },
      { type: "add", text: "", newNo: 4 },
      { type: "add", text: "### Fixed", newNo: 5 },
      { type: "add", text: "- Invoice totals round once per invoice, not per line, so totals no longer drift by a cent.", newNo: 6 },
      { type: "context", text: "## 4.12.0", oldNo: 3, newNo: 7 },
      { type: "context", text: "", oldNo: 4, newNo: 8 },
    ],
  },
];

export const CHANGE_SUMMARY: ChangeItem[] = [
  { id: "files", label: "Files changed", before: "0", after: "3", delta: "+3", direction: "up", sentiment: "neutral" },
  { id: "tests", label: "Billing tests passing", before: `${RUN.tests - 2}`, after: `${RUN.tests}`, delta: "+2", direction: "up", sentiment: "good" },
  { id: "inv", label: `${INVOICE.number} total`, before: INVOICE.before, after: INVOICE.after, delta: "−$0.01", direction: "down", sentiment: "good" },
];

export const CHANGE_COMMENTS: ChangeReviewComment[] = [
  {
    id: "c1",
    fileId: "totals",
    line: 19,
    author: REVIEWER,
    createdAt: "14:10",
    body: "Can toCents lose precision on the $0.023 storage rate?",
  },
  {
    id: "c2",
    fileId: "totals",
    parentId: "c1",
    author: AGENT_PERSON,
    createdAt: "14:10",
    body: "No: toCents keeps four decimals of a cent, so $4.1975 stays exact until the one round at the end.",
  },
];

/* ── Step 6 · Create pull request ─────────────────────────────────────────── */

export const PR_DESCRIPTION = [
  `Fixes ${INVOICE.number} and 1,284 other open invoices that billed one cent too much.`,
  "",
  "- Sum exact line amounts and round once per invoice",
  "- Update the 2 tests that expected per-line rounding",
  "- Changelog entry under Fixed",
  "",
  `Preview: ${RUN.previewUrl}`,
].join("\n");

export const BRANCH_OPTIONS = [
  { value: "main", label: "main" },
  { value: "release/4.12", label: "release/4.12" },
];

export const REVIEWER_OPTIONS = [
  { value: REVIEWER.id, label: REVIEWER.name },
  { value: "sam", label: "Sam Ortiz" },
  { value: "lena", label: "Lena Novak" },
];

/* ── Step 7 · PR overview ─────────────────────────────────────────────────── */

export const PR_CHECKS = [
  { id: "build", name: "Build", detail: "48s", state: "passed" as const },
  { id: "tests", name: "Billing tests", detail: `${RUN.tests} passed`, state: "passed" as const },
  { id: "lint", name: "Lint and types", detail: "0 errors", state: "passed" as const },
  { id: "preview", name: "Vercel preview", detail: "Ready", state: "passed" as const },
];

export const PR_COMMENTS = [
  {
    id: "r1",
    author: REVIEWER,
    createdAt: "Dec 1, 14:11",
    body: "Checked INV-1842 on the preview: $807.82. Approving.",
  },
  {
    id: "r2",
    author: { id: USER.id, name: USER.name, initials: USER.initials },
    createdAt: "Dec 1, 14:11",
    body: "@Priya Shah thanks. Merging once checks are green.",
  },
];

/* ── Step 8 · Published ───────────────────────────────────────────────────── */

/** How it shipped, every step done: a vertical kit ProgressSteps. */
export const SHIPPED_STEPS: ProgressStepsItem[] = [
  { id: "e1", label: "Plan approved · 14:02", description: "6 steps, 2 need your OK" },
  { id: "e2", label: "Deploy approved · 14:07", description: `All ${RUN.tests} tests passed` },
  { id: "e3", label: "Preview checked · 14:09", description: `${INVOICE.number} totals ${INVOICE.after}` },
  { id: "e4", label: "Change reviewed · 14:10", description: "3 files accepted, 1 question answered" },
  { id: "e5", label: `PR #${RUN.pr} merged · 14:12`, description: `${RUN.branch} → ${RUN.base}` },
  { id: "e6", label: "Live in production · 14:13", description: "Changelog published" },
];

export const SHIPPED_CHANGES: ChangeItem[] = [
  { id: "drift", label: "Open invoices off by a cent", before: "1,284", after: "0", delta: "−1,284", direction: "down", sentiment: "good" },
  { id: "tests", label: "Billing tests passing", before: `${RUN.tests - 2}`, after: `${RUN.tests}`, delta: "+2", direction: "up", sentiment: "good" },
  { id: "cost", label: "Agent cost", before: "$0.00", after: "$0.52", delta: "+$0.52", direction: "up", sentiment: "neutral" },
];

/* ── The steps ────────────────────────────────────────────────────────────── */

export type ShowcaseDoc = { label: string; href: string };

export interface ShowcaseStep {
  slug: string;
  label: string;
  /** One line under the step heading in the docs page. */
  lead: string;
  /** Kit pieces the step renders, each linking to its docs page. */
  builtWith: ShowcaseDoc[];
}

const component = (id: string, label: string): ShowcaseDoc => ({ label, href: `/components/${id}` });
const block = (slug: string, label: string): ShowcaseDoc => ({ label, href: `/blocks/${slug}` });
const screen = (slug: string, label: string): ShowcaseDoc => ({ label, href: `/screens/${slug}` });

const SHELL = [component("sidenav", "SideNav"), component("drawer", "Drawer"), component("pageheader", "PageHeader")];

export const STEPS: ShowcaseStep[] = [
  {
    slug: "plan-review",
    label: "Plan review",
    lead: "The Planner proposes six steps with their risk and why. You set how far it may go alone and approve.",
    builtWith: [screen("plan-review", "PlanReviewScreen")],
  },
  {
    slug: "run-in-progress",
    label: "Run in progress",
    lead: "Every step, who ran it and what it cost, while the Tester reruns the suite.",
    builtWith: [...SHELL, block("run-detail", "RunDetail")],
  },
  {
    slug: "approval-required",
    label: "Approval required",
    lead: "Tests pass. The deploy waits at the gate until you approve it.",
    builtWith: [screen("run-handoffs", "RunHandoffsScreen")],
  },
  {
    slug: "review-deployment",
    label: "Review deployment",
    lead: `The preview regenerated ${INVOICE.number}. Check the proof before the code goes for review.`,
    builtWith: [
      ...SHELL,
      component("invoicedocument", "InvoiceDocument"),
      component("donecheck", "DoneCheck"),
      component("changesummary", "ChangeSummary"),
    ],
  },
  {
    slug: "change-review",
    label: "Change review",
    lead: "Three files, line by line, with the reviewer's question and the agent's answer.",
    builtWith: [...SHELL, block("change-review", "ChangeReview")],
  },
  {
    slug: "create-pull-request",
    label: "Create pull request",
    lead: "The agent drafted the title and description. Pick reviewers and open it.",
    builtWith: [
      ...SHELL,
      component("card", "Card"),
      component("field", "Field"),
      component("input", "Input"),
      component("textarea", "Textarea"),
      component("select", "Select"),
      component("multiselect", "MultiSelect"),
      component("checkbox", "Checkbox"),
      component("changesummary", "ChangeSummary"),
    ],
  },
  {
    slug: "pr-overview",
    label: "PR overview",
    lead: "Checks are green and Priya approved. Merge it.",
    builtWith: [
      ...SHELL,
      component("badge", "Badge"),
      component("table", "Table"),
      component("avatargroup", "AvatarGroup"),
      component("commentthread", "CommentThread"),
      component("card", "Card"),
    ],
  },
  {
    slug: "published",
    label: "Published",
    lead: "The fix is live. Here is what moved, and how it got there.",
    builtWith: [...SHELL, component("alert", "Alert"), component("changesummary", "ChangeSummary"), component("card", "Card"), component("progresssteps", "ProgressSteps")],
  },
];

/** A ?step= value (slug or 1-based number) to a step index; the first step when it matches none. */
export function stepIndex(value: string | null | undefined): number {
  if (!value) return 0;
  const bySlug = STEPS.findIndex((step) => step.slug === value);
  if (bySlug >= 0) return bySlug;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= STEPS.length ? n - 1 : 0;
}

/** Messages between the docs page and the step frame. */
export type ShowcaseMessage =
  | { type: "showcase:next" }
  | { type: "showcase:key"; key: "ArrowLeft" | "ArrowRight" }
  | { type: "showcase:step"; index: number };

export const SHOWCASE_PATH = "/showcase/ship-the-billing-fix";
export const SHOWCASE_FRAME_PATH = "/frame/showcase/ship-the-billing-fix";
