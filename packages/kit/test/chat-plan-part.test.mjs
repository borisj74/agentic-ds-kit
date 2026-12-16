/**
 * AgentPlan's opt-in long-plan props (maxVisibleSteps, stickyFooter, approvalLinks, acceptLabel,
 * onDeny) with their defaults unchanged, and Chat's plan part (AgentPlan in an answer with those
 * on). SSR through the CSS stub. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit).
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

let h;
let AgentPlan;
let Chat;

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  h = (type, props) => renderToStaticMarkup(React.createElement(type, props));
  ({ AgentPlan } = await import("../dist/ui/AgentPlan/AgentPlan.js"));
  ({ Chat } = await import("../dist/ui/Chat/Chat.js"));
});

const STEPS = [
  { id: "p1", label: "Check payment history" },
  { id: "p2", label: "Draft the reminders" },
  { id: "p3", label: "Send 12 reminder emails", needsApproval: true },
  { id: "p4", label: "Log the reminders" },
  { id: "p5", label: "Create a call task" },
];

const rows = (out) => out.split("<li").slice(1);

describe("AgentPlan long-plan props", () => {
  test("defaults unchanged: every step, Accept plan, plain summary, no Deny, no sticky footer", () => {
    const out = h(AgentPlan, { title: "Plan", steps: STEPS, onAccept: () => {} });
    assert.equal(rows(out).length, 5);
    assert.ok(out.includes(">Accept plan<"));
    assert.ok(!out.includes("Show all"));
    assert.ok(!out.includes(">Deny<"));
    assert.ok(!out.includes("<a "));
    assert.doesNotMatch(out, /_footerSticky_/);
    assert.ok(out.includes("5 steps · 1 needs approval"));
  });

  test("summary counts in agreement: 1 needs approval, 2 need approval", () => {
    const two = STEPS.map((step) => (step.id === "p4" ? { ...step, needsApproval: true } : step));
    assert.ok(h(AgentPlan, { title: "Plan", steps: STEPS }).includes("5 steps · 1 needs approval"));
    assert.ok(h(AgentPlan, { title: "Plan", steps: two }).includes("5 steps · 2 need approval"));
  });

  test("without lanes, the Approval step says its risk in words on the tool line; others keep their risk Badge", () => {
    const steps = [
      { id: "r1", label: "Draft the reminders", tool: "email.draft", target: "ap@acme.example", risk: "low" },
      { id: "r2", label: "Send 12 reminder emails", tool: "email.send", target: "ap@acme.example", risk: "medium", needsApproval: true },
    ];
    const items = rows(h(AgentPlan, { title: "Plan", steps }));
    assert.match(items[0], />Low risk</, "Low risk Badge stays");
    assert.ok(items[1].includes(">Approval<"));
    assert.doesNotMatch(items[1], /<span[^>]*_approval_[^>]*>Medium risk</, "no second Badge");
    assert.match(items[1], /<span>Medium risk<\/span><\/p>/, "risk as words at the end of the tool line");
    const done = rows(h(AgentPlan, { title: "Plan", steps, status: "complete" }));
    assert.match(done[1], />Medium risk</, "a done step keeps its risk Badge");
    assert.ok(!done[1].includes(">Approval<"));
  });

  test("maxVisibleSteps folds to the first steps plus Show all N steps", () => {
    const out = h(AgentPlan, { title: "Plan", steps: STEPS, maxVisibleSteps: 3 });
    const items = rows(out);
    assert.equal(items.length, 4, "3 steps and the Show all row");
    assert.ok(items[3].includes("Show all 5 steps"));
    assert.ok(!out.includes("Log the reminders"));
  });

  test("maxVisibleSteps never hides a single step", () => {
    const out = h(AgentPlan, { title: "Plan", steps: STEPS.slice(0, 4), maxVisibleSteps: 3 });
    assert.equal(rows(out).length, 4);
    assert.ok(!out.includes("Show all"));
  });

  test("maxVisibleSteps keeps the current or failed step on screen", () => {
    const out = h(AgentPlan, { title: "Plan", steps: [...STEPS, { id: "p6", label: "Close out" }, { id: "p7", label: "Report" }], status: "failed", currentStepId: "p5", maxVisibleSteps: 3 });
    assert.ok(out.includes("Create a call task"));
    assert.ok(out.includes("Show all 7 steps"));
  });

  test("approvalLinks: the count links to the first step needing approval; the footer says how many", () => {
    const out = h(AgentPlan, { title: "Plan", steps: STEPS, onAccept: () => {}, editable: false, approvalLinks: true });
    const id = out.match(/<li id="([^"]+-step-p3)"/)?.[1];
    assert.ok(id, "step 3 has an id");
    assert.match(out, new RegExp(`<a href="#${id}"[^>]*>1 needs approval</a>`));
    assert.ok(out.includes("1 step needs your approval"));
  });

  test("acceptLabel, onDeny and stickyFooter", () => {
    const out = h(AgentPlan, { title: "Plan", steps: STEPS, onAccept: () => {}, acceptLabel: "Approve plan", onDeny: () => {}, stickyFooter: true });
    assert.ok(out.includes(">Approve plan<"));
    assert.ok(out.includes(">Deny<"));
    assert.ok(out.indexOf(">Deny<") < out.indexOf(">Approve plan<"), "Deny before the primary");
    // The sticky wrapper Chat finds by data-plan-footer holds the kit footer with the accept button.
    assert.match(out, /<div class="[^"]*_footerSticky_[^"]*" data-plan-footer=""><footer[^>]*>.*data-plan-accept=""/);
  });
});

describe("Chat plan part", () => {
  const messages = [
    { role: "user", content: "What should we do?" },
    {
      role: "assistant",
      content: "Here is a plan.",
      parts: [{ type: "plan", plan: { title: "Collect 12 invoices", steps: STEPS, acceptLabel: "Approve plan", onAccept: () => {}, onDeny: () => {} } }],
    },
  ];

  test("renders AgentPlan in the answer, folded, linked, with a sticky footer", () => {
    const out = h(Chat, { title: "Assistant", messages });
    assert.ok(out.includes("Collect 12 invoices"));
    assert.ok(out.includes("Show all 5 steps"));
    assert.match(out, />1 needs approval<\/a>/);
    assert.match(out, /_footerSticky_/);
    assert.ok(out.includes(">Approve plan<"));
  });

  test("the plan's own props win over the part defaults", () => {
    const out = h(Chat, {
      title: "Assistant",
      messages: [{ ...messages[1], parts: [{ type: "plan", plan: { ...messages[1].parts[0].plan, maxVisibleSteps: 10, stickyFooter: false } }] }],
    });
    assert.ok(!out.includes("Show all"));
    assert.doesNotMatch(out, /_footerSticky_/);
  });

  test("no plan-waiting chip on the server render", () => {
    const out = h(Chat, { title: "Assistant", messages });
    assert.ok(!out.includes("Plan waiting for approval"));
  });
});

describe("Chat card part", () => {
  test("renders caller content inside the assistant message, after the text", async () => {
    const React = await import("react");
    const { Card } = await import("../dist/ui/Card/Card.js");
    const card = React.createElement(Card, { eyebrow: "Answer", title: "Credits by reason" }, "Body");
    const out = h(Chat, {
      title: "Ask",
      messages: [
        { role: "user", content: "How much did we credit?" },
        { role: "assistant", content: "Here is November.", parts: [{ type: "card", card }] },
      ],
    });
    const answer = out.indexOf("Here is November.");
    assert.ok(answer > out.indexOf("How much did we credit?"));
    assert.ok(out.indexOf("Credits by reason") > answer, "the card follows the answer text");
    assert.ok(out.includes(">Answer<"));
  });

  test("other parts are unchanged when no card part is passed", () => {
    const out = h(Chat, {
      title: "Ask",
      messages: [{ role: "assistant", content: "Done.", parts: [{ type: "sources", label: "Stripe" }] }],
    });
    assert.ok(out.includes("Stripe"));
    assert.equal(out.split("<article").length - 1, 1, "only the message article, no card");
  });
});

describe("Chat reading column, brand header and assistant mark (opt-in)", () => {
  const messages = [
    { role: "user", content: "How much?" },
    { role: "assistant", content: "This much." },
  ];

  test("defaults unchanged: no column, default header with the status dot, no mark", () => {
    const out = h(Chat, { title: "Ask", status: "Reads Stripe", messages });
    assert.doesNotMatch(out, /_readingColumn_/);
    assert.doesNotMatch(out, /_headerBrand_/);
    assert.match(out, /_statusDot_/);
    assert.doesNotMatch(out, /_assistantMark_/);
  });

  test("readingColumn, headerTone brand and assistantMark", () => {
    const out = h(Chat, { title: "Ask", status: "Reads Stripe", messages, readingColumn: true, headerTone: "brand", assistantMark: true });
    assert.match(out, /_readingColumn_/);
    assert.match(out, /_headerBrand_/);
    assert.doesNotMatch(out, /_statusDot_/);
    assert.ok(out.includes("Reads Stripe"));
    assert.equal((out.match(/_assistantMark_[^"]*" aria-hidden="true"/g) ?? []).length, 1, "one mark, on the assistant message only");
  });
});
