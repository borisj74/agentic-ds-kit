import type {
  Workflow,
  WorkflowBuilderUser,
  WorkflowBuilderWorkspace,
  WorkflowStep,
  WorkflowTestRun,
  WorkflowValidationIssue,
} from "./WorkflowBuilderScreen.types";

/* Northwind's Failed payment recovery, on the same fixed day as the other screens (2026-11-20,
   sample clock 15:00 UTC), so times read the same on the server and in the browser. */

export const SAMPLE_WORKFLOW_WORKSPACE: WorkflowBuilderWorkspace = { name: "Northwind" };

export const SAMPLE_WORKFLOW_USER: WorkflowBuilderUser = { name: "Alex Morgan", email: "alex@northwind.example" };

/** Payment failed → Dunning retries → Paid? yes: Send receipt / no: Wait 3 days → Approval (Alex Morgan) → Collections. */
export const SAMPLE_WORKFLOW: Workflow = {
  id: "wf_failed_payment",
  name: "Failed payment recovery",
  status: "draft",
  savedAt: "2026-11-20T14:58:00Z",
  savedLabel: "2 min ago",
  steps: [
    {
      id: "step_trigger",
      type: "trigger",
      kind: "payment-failed",
      name: "Payment failed",
      summary: "When a Stripe payment fails over $50",
      status: "configured",
      config: { source: "Stripe", minAmount: "50" },
    },
    {
      id: "step_dunning",
      type: "agent",
      kind: "dunning",
      name: "Dunning agent retries",
      summary: "3 tries over 5 days, emails after each",
      status: "configured",
      permission: "risk",
      config: { instructions: "Retry the card up to 3 times over 5 days and email the billing contact after each try.", notify: true },
    },
    {
      id: "step_paid",
      type: "logic",
      kind: "condition",
      name: "Paid?",
      status: "configured",
      config: { field: "Invoice status", operator: "is", value: "Paid" },
      branches: [
        {
          id: "branch_paid",
          label: "Paid",
          outcome: "yes",
          steps: [
            {
              id: "step_receipt",
              type: "action",
              kind: "send-email",
              name: "Send receipt",
              status: "configured",
              config: { to: "Billing contact", template: "Payment receipt" },
            },
          ],
        },
        {
          id: "branch_unpaid",
          label: "Unpaid",
          outcome: "no",
          steps: [
            {
              id: "step_wait",
              type: "logic",
              kind: "wait",
              name: "Wait 3 days",
              status: "configured",
              config: { days: "3", businessDays: false },
            },
            {
              id: "step_approval",
              type: "logic",
              kind: "approval",
              name: "Approval",
              status: "configured",
              config: { approver: "Alex Morgan", note: "Check the account before it goes to collections." },
            },
            {
              id: "step_collections",
              type: "agent",
              kind: "collections",
              name: "Collections agent",
              summary: "Opens a case and sends a final notice",
              status: "configured",
              permission: "ask",
              config: { instructions: "Open a collections case and send the final notice.", notify: true },
            },
          ],
        },
      ],
    },
  ],
};

/** Apply patch to each step on any path, by id. */
function patchSteps(steps: WorkflowStep[], patches: Record<string, Partial<WorkflowStep>>): WorkflowStep[] {
  return steps.map((step) => ({
    ...step,
    ...patches[step.id],
    ...(step.branches ? { branches: step.branches.map((branch) => ({ ...branch, steps: patchSteps(branch.steps, patches) })) } : {}),
  }));
}

/** The same workflow with two steps that stop Publish: Send receipt has no template and Approval has no approver. */
export const SAMPLE_WORKFLOW_NEEDS_SETUP: Workflow = {
  ...SAMPLE_WORKFLOW,
  steps: patchSteps(SAMPLE_WORKFLOW.steps, {
    step_receipt: { status: "needs-setup", error: "Pick an email template", config: { to: "Billing contact", template: "" } },
    step_approval: { status: "needs-setup", error: "Pick who approves", config: { note: "" } },
  }),
};

/** The same workflow with a step that can't run as set up: the Collections agent is paused. */
export const SAMPLE_WORKFLOW_ERROR: Workflow = {
  ...SAMPLE_WORKFLOW,
  steps: patchSteps(SAMPLE_WORKFLOW.steps, {
    step_collections: { status: "error", error: "The Collections agent is paused. Resume it or pick another agent." },
  }),
};

export const SAMPLE_WORKFLOW_VALIDATION: WorkflowValidationIssue[] = [
  { stepId: "step_receipt", message: "Send receipt: pick an email template." },
  { stepId: "step_approval", message: "Approval: pick who approves." },
];

/** A test run on the Unpaid path, waiting for Alex Morgan's approval. */
export const SAMPLE_WORKFLOW_TEST_RUN: WorkflowTestRun = {
  status: "waiting",
  runId: "run_7q2k",
  steps: [
    { stepId: "step_trigger", status: "done", duration: "0.2s", detail: "Test event: INV-2041, $1,240" },
    { stepId: "step_dunning", status: "done", duration: "4.1s", detail: "3 retries, all declined" },
    { stepId: "step_paid", status: "done", duration: "0.1s", detail: "Unpaid: took the No branch" },
    { stepId: "step_wait", status: "done", duration: "0s", detail: "Skipped in test runs" },
    { stepId: "step_approval", status: "approval", detail: "Waiting for Alex Morgan" },
    { stepId: "step_collections", status: "pending" },
  ],
};

/** A new workflow: no steps yet, so the flow asks for a trigger. */
export const SAMPLE_WORKFLOW_EMPTY: Workflow = {
  id: "wf_new",
  name: "Untitled workflow",
  status: "draft",
  savedAt: "2026-11-20T15:00:00Z",
  savedLabel: "just now",
  steps: [],
};
