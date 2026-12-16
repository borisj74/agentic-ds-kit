import type { AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import type { PlanReviewScreenPlan, PlanReviewScreenUser, PlanReviewScreenWorkspace } from "./PlanReviewScreen.types";

/** Example steps: the billing fix, six steps, the riskiest Medium, two that wait for your OK. */
export const SAMPLE_PLAN_STEPS: AgentPlanStep[] = [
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
    label: "Run all 214 billing tests",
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
    label: "Deploy a preview and regenerate INV-1842",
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
    target: "northwind/billing",
    risk: "low",
    needsApproval: true,
    why: "A person reviews the code before it ships",
  },
];

/** The same plan with a production deploy in step 5: one High risk step that waits for your OK. */
export const SAMPLE_PLAN_STEPS_HIGH_RISK: AgentPlanStep[] = SAMPLE_PLAN_STEPS.map((step) =>
  step.id === "p5"
    ? {
        ...step,
        label: "Deploy to production and regenerate November invoices",
        target: "Production",
        risk: "high",
        why: "Rewrites 1,284 customer invoices, and sent invoices can't be taken back",
      }
    : step,
);

/** Example plan, waiting for your OK. */
export const SAMPLE_PLAN: PlanReviewScreenPlan = {
  title: "Ship the billing fix",
  question: "Run this plan to fix INV-1842?",
  planTitle: "Round invoice totals once, not per line",
  agent: "Planner",
  target: "northwind/billing",
  owner: { name: "Alex Morgan" },
  proposedAt: "14:02",
  estimate: { time: "~4 min", cost: "~$0.80" },
  steps: SAMPLE_PLAN_STEPS,
  changes: [
    {
      id: "invoices",
      label: "Stripe invoices off by a cent",
      before: "1,284",
      after: "0",
      delta: "−1,284",
      direction: "down",
      sentiment: "good",
      why: "November invoices, regenerated after the deploy",
    },
    {
      id: "inv-1842",
      label: "INV-1842 total",
      before: "$807.83",
      after: "$807.82",
      delta: "−$0.01",
      direction: "down",
      sentiment: "good",
      why: "Globex Corporation",
    },
    {
      id: "files",
      label: "Files in northwind/billing",
      before: "0",
      after: "3",
      delta: "+3",
      direction: "up",
      sentiment: "neutral",
      why: "totals.ts, totals.test.ts, CHANGELOG.md",
    },
  ],
};

export const SAMPLE_PLAN_WORKSPACE: PlanReviewScreenWorkspace = { name: "Northwind" };
export const SAMPLE_PLAN_USER: PlanReviewScreenUser = { name: "Alex Morgan", email: "alex@northwind.example" };
