/**
 * AgentChatWorkspaceScreen: the landmarks and h1, the chat list (search, filter, row badges in
 * words), the header, the plan part in the thread, the dock (approval, failed step) and the one solid
 * primary, the case file (lead figure, payment strip, oldest invoices, facts), and the thinking, loading
 * and empty states. Runs against the built kit (dist): build first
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
    assert.ok(!out.includes("Collections agent · Acme Logistics"), "the subtitle drops the customer");
  });

  test("header: the subtitle says what waits; Copy chat link and one ⋯ menu, no second ⋯", () => {
    const waiting = render({ plan: PLAN });
    assert.match(waiting, /Collections agent · (<[^>]+>)*Plan waiting for your OK/);
    const noApproval = render({ plan: { ...PLAN, steps: STEPS.map((step) => ({ ...step, needsApproval: false })) } });
    assert.ok(noApproval.includes("Plan ready for review"));
    assert.ok(waiting.includes(">Copy chat link<"));
    assert.equal([...waiting.matchAll(/aria-label="More actions"/g)].length, 1);
    assert.doesNotMatch(waiting, /<button[^>]*_outline_[^>]*>(<svg.*?<\/svg>)?<span>All agents<\/span><\/button>/, "All agents is not a header Button");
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

  test("chat rows: the last line alone (no agent prefix), the time beside the title, the open Acme chat waits", () => {
    const out = render();
    assert.ok(out.includes(">Drafted a 5-step plan for 12 overdue invoices<"));
    assert.ok(!out.includes("Collections agent: "), "no agent prefix");
    assert.ok(out.includes(">2m<"));
    assert.ok(out.includes(">Approval<"), "the sample Acme chat needs approval");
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
    assert.match(thread, />1 needs approval<\/a>/);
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

  test("thread: the context chip names the customer and its overdue invoices", () => {
    const out = render();
    assert.ok(out.includes("Acme Logistics · 12 overdue invoices"));
  });

  test("case file: Case and Run log tabs, no Invoices tab, a square Avatar and the name", () => {
    const out = render();
    assert.match(out, /role="tablist"[^>]*aria-label="Case file"|aria-label="Case file"[^>]*role="tablist"/);
    assert.match(out, /role="tab"[^>]*>(<[^>]+>)*Case</);
    assert.ok(out.includes("Run log"));
    assert.doesNotMatch(out, /role="tab"[^>]*>(<[^>]+>)*Invoices/);
    assert.ok(!out.includes(">Context<"), "no Context meta");
  });

  test("case file: the balance as given, count and oldest, the three oldest invoices and the rest in one row", () => {
    const out = render();
    assert.ok(out.includes("Balance overdue"));
    assert.ok(out.includes("$48,210.00"));
    assert.ok(out.includes("12 invoices · oldest 47 days"));
    for (const number of ["INV-2041", "INV-2056", "INV-2063"]) assert.ok(out.includes(`>${number}<`), number);
    assert.ok(!out.includes(">INV-2079<"), "only the oldest three by number");
    assert.ok(out.includes(">47 days<"));
    assert.ok(out.includes("9 more, 3–36 days late"));
    assert.ok(out.includes("$31,710.00"));
    assert.ok(out.includes("All 12"));
    for (const label of ["AP contact", "Terms · owner"]) assert.ok(out.includes(label), label);
  });

  test("case file: the sample amounts add up to the balance", () => {
    const cents = (amount) => Math.round(Number(amount.replace(/[$,]/g, "")) * 100);
    const { invoices, balance, restAmount } = SAMPLE.SAMPLE_CONTEXT;
    assert.equal(invoices.reduce((sum, invoice) => sum + cents(invoice.amount), 0), cents(balance));
    const byAge = [...invoices].sort((a, b) => b.daysOverdue - a.daysOverdue);
    assert.equal(byAge.slice(3).reduce((sum, invoice) => sum + cents(invoice.amount), 0), cents(restAmount));
  });

  test("payment strip: exactly 12 months, January first, each cell named by month and status", () => {
    const { months } = SAMPLE.SAMPLE_CONTEXT.paymentHistory;
    assert.equal(months.length, 12);
    const out = render();
    assert.ok(out.includes('aria-label="Payments, Jan to Dec"'));
    const strip = out.slice(out.indexOf('aria-label="Payments, Jan to Dec"'));
    const names = [...strip.matchAll(/<li[^>]*><span[^>]*>([A-Z][a-z]{2}, [a-z ]+)<\/span><\/li>/g)].map((match) => match[1]);
    assert.equal(names.length, 12);
    assert.equal(names[0], `Jan, ${months[0]}`);
    assert.equal(names[11], `Dec, ${months[11]}`);
    assert.deepEqual(names.map((name) => name.split(", ")[1]), months);
  });

  test("case file parts are optional: no balance, no history, no lead figure or strip", () => {
    const out = render({ context: { ...SAMPLE.SAMPLE_CONTEXT, balance: undefined, restAmount: undefined, paymentHistory: undefined } });
    assert.ok(!out.includes("Balance overdue"));
    assert.ok(!out.includes("Payments, Jan to Dec"));
    assert.ok(out.includes("9 more, 3–36 days late"));
  });

  test("no className on kit roots: the screen source passes none to Chat, ListView or ShimmerText", async () => {
    const { readFile } = await import("node:fs/promises");
    const source = await readFile(new URL("../ui/AgentChatWorkspaceScreen/AgentChatWorkspaceScreen.tsx", import.meta.url), "utf8");
    for (const name of ["Chat", "ListView", "ShimmerText"]) {
      assert.doesNotMatch(source, new RegExp(`<${name}\\b[^>]*className=`), name);
    }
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
