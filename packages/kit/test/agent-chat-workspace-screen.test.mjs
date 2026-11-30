/**
 * AgentChatWorkspaceScreen: the landmarks and h1, the chat list (search, filter, row badges in
 * words), the plan part in the thread, the dock (approval, failed step) and the one solid primary, the context
 * tabs, and the thinking, loading and empty states. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit). CSS imports are stubbed so the pieces render on the server.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let React;
let renderToStaticMarkup;
let AgentChatWorkspaceScreen;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentChatWorkspaceScreen } = await import("../dist/ui/AgentChatWorkspaceScreen/AgentChatWorkspaceScreen.js"));
  SAMPLE = await import("../dist/ui/AgentChatWorkspaceScreen/agentChatWorkspace.sample.js");
});

/* Fixtures: the dist sample module keeps only what the screen itself imports. */
const STEPS = [
  { id: "s1", label: "Check payment history and open disputes", tool: "crm.lookup", risk: "low" },
  { id: "s2", label: "Draft one reminder per overdue invoice", tool: "email.draft", risk: "low" },
  { id: "s3", label: "Send 12 reminder emails", tool: "email.send", risk: "medium", needsApproval: true },
  { id: "s4", label: "Log the reminders in the CRM notes", tool: "crm.update_notes", risk: "low" },
  { id: "s5", label: "Create a call task for the 3 oldest invoices", tool: "tasks.create", risk: "low" },
];
const PLAN = { title: "Collect Acme's 12 overdue invoices", steps: STEPS, status: "draft" };
const APPROVAL = {
  title: "Send 12 reminder emails?",
  risk: "medium",
  action: { kind: "command", command: "email.send --template overdue-reminder --to ap@acmelogistics.example" },
  status: "pending",
};
const THINKING_STEPS = [
  { label: "Reading Acme's open invoices", status: "done", durationMs: 1200 },
  { label: "Checking payment history and disputes", status: "active" },
];

const render = (props = {}) => renderToStaticMarkup(React.createElement(AgentChatWorkspaceScreen, props));

/** Solid primary Buttons in the markup, by the kit Button's class names. */
function solidPrimaries(out) {
  return [...out.matchAll(/<button[^>]*class="[^"]*solid[^"]*primary[^"]*"[^>]*>/gi)].length;
}

describe("AgentChatWorkspaceScreen", () => {
  test("own main named for the chat, the chat as h1, breadcrumb and the app nav", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Chats: Acme Logistics · overdue invoices"/);
    assert.match(out, /<h1[^>]*>Acme Logistics · overdue invoices<\/h1>/);
    assert.ok(out.includes('aria-label="App"'));
    assert.ok(out.includes("Collections agent · Acme Logistics"));
  });

  test("chat list: search region, Search chats, the filter, New chat and the rows", () => {
    const out = render();
    assert.match(out, /role="search"[^>]*aria-label="Filter chats"|aria-label="Filter chats"[^>]*role="search"/);
    assert.ok(out.includes('aria-label="Search chats"'));
    assert.ok(out.includes('placeholder="Search chats"'));
    assert.ok(out.includes('aria-keyshortcuts="/"'));
    for (const label of ["All", "Unread", "Approvals", "New chat", "Brightline Foods · payment plan"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes("2 new"));
  });

  test("Approval wins over unread, in words", () => {
    const out = render({ conversations: SAMPLE.SAMPLE_CONVERSATIONS.map((chat, index) => (index === 0 ? { ...chat, unread: 3, needsApproval: true } : chat)) });
    assert.ok(out.includes(">Approval<"));
    assert.ok(!out.includes("3 new"));
  });

  test("default: the draft plan in the latest answer, folded, Approve plan the one solid primary, no dock", () => {
    const out = render({ plan: PLAN });
    assert.ok(!out.includes('aria-label="Approvals"'), "no dock for a plan alone");
    const thread = out.slice(out.indexOf('role="log"'));
    assert.ok(thread.includes("Collect Acme&#x27;s 12 overdue invoices") || thread.includes("Collect Acme's 12 overdue invoices"), "the plan is in the thread");
    assert.ok(thread.includes("Show all 5 steps"));
    assert.match(thread, />1 need approval<\/a>/);
    assert.ok(out.includes(">Approve plan<"));
    assert.equal(solidPrimaries(out), 1);
  });

  test("onDenyPlan adds Deny before Approve plan; left out, no Deny", () => {
    const withDeny = render({ plan: PLAN, onDenyPlan: () => {} });
    assert.ok(withDeny.indexOf(">Deny<") > 0 && withDeny.indexOf(">Deny<") < withDeny.indexOf(">Approve plan<"));
    assert.ok(!render({ plan: PLAN }).includes(">Deny<"));
  });

  test("a plan part the app already put in the thread is not added twice", () => {
    const messages = [{ id: "a", role: "assistant", content: "Plan.", parts: [{ type: "plan", plan: { title: "Own plan", steps: STEPS } }] }];
    const out = render({ plan: PLAN, messages });
    assert.ok(out.includes("Own plan"));
    const thread = out.slice(out.indexOf('role="log"'));
    assert.ok(!thread.includes("Collect Acme"), "the screen's plan is not added");
  });

  test("awaiting approval: the ApprovalCard with the exact command, Approve the one solid primary", () => {
    const out = render({
      plan: { ...PLAN, status: "running", currentStepId: "s3" },
      approval: APPROVAL,
    });
    assert.ok(out.includes("Send 12 reminder emails?"));
    assert.ok(out.includes("email.send --template overdue-reminder"));
    assert.ok(out.includes("Medium risk"));
    assert.ok(out.includes(">Approve<") || out.includes("Approve"));
    assert.equal(solidPrimaries(out), 1);
    assert.ok(out.includes("Needs your OK"));
    assert.ok(out.includes('aria-label="Approvals"'));
    assert.ok(out.indexOf("Send 12 reminder emails?") < out.indexOf('role="log"'), "the card is in the dock, before the thread");
  });

  test("error: a danger Alert with the title, and the plan's failed step", () => {
    const out = render({
      plan: {
        ...PLAN,
        status: "failed",
        currentStepId: "s4",
        steps: STEPS.map((step) => (step.id === "s4" ? { ...step, error: "CRM returned 503" } : step)),
      },
      error: { title: "Couldn't log the reminders in the CRM" },
    });
    assert.ok(out.includes("Couldn&#x27;t log the reminders in the CRM") || out.includes("Couldn't log the reminders in the CRM"));
    assert.ok(out.includes("CRM returned 503"));
    assert.ok(out.includes("A step failed"));
  });

  test("no dock without an approval or an error", () => {
    const out = render();
    assert.ok(!out.includes('aria-label="Approvals"'));
  });

  test("context: Customer, Invoices with a count, Run log, and the customer rows", () => {
    const out = render();
    for (const label of ["Customer", "Invoices", "Run log", "Account owner", "Balance due"]) assert.ok(out.includes(label), label);
    assert.match(out, /role="tablist"/);
  });

  test("thinking: the step list and Stop", () => {
    const out = render({ messages: [SAMPLE.SAMPLE_MESSAGES[0]], thinking: true, thinkingSteps: THINKING_STEPS, onStop: () => {} });
    assert.ok(out.includes("Checking payment history and disputes"));
    assert.ok(out.includes("Stop"));
    assert.ok(out.includes("Thinking"));
  });

  test("loading: aria-busy main and the skeleton labels", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(out.includes("Loading chats"));
    assert.ok(out.includes("Loading context"));
  });

  test("empty: no chat rows, the list's Empty and the guided start", () => {
    const out = render({ empty: true });
    assert.ok(out.includes("No chats yet"));
    assert.ok(!out.includes("Brightline Foods · payment plan"));
    assert.ok(out.includes("What should an agent look into?"));
  });
});
