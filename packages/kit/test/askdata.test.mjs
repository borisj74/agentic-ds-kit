/**
 * AskData: the question, the lead and the answer Card inside the assistant message (Chat card
 * part); the check row says whether the rows add up; method text, filters and query; one solid
 * primary with Send soft. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit). CSS imports are stubbed so the block renders on the server.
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
let AskData;

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  h = (props) => renderToStaticMarkup(React.createElement(AskData, props));
  ({ AskData } = await import("../dist/ui/AskData/AskData.js"));
});

const usd = (value) => `$${value.toLocaleString("en-US")}`;

const answer = (overrides = {}) => ({
  eyebrow: "Answer",
  title: "Credits issued in November, by reason",
  meta: "09:14",
  figure: "$18,420",
  figureNote: "61 credit notes · up 32% from $13,950 in October",
  rows: [
    { label: "Billing error", value: 7860, meta: "22 notes" },
    { label: "Service outage, 12 Nov", value: 5240, meta: "14 notes" },
    { label: "Goodwill", value: 3180, meta: "17 notes" },
    { label: "Duplicate charge", value: 2140, meta: "8 notes" },
  ],
  valueFormatter: usd,
  total: { label: "4 reasons add up to the total", value: 18420, mismatchLabel: "The reasons do not add up to the total" },
  method: {
    heading: "How this was worked out",
    text: "The agent read 61 credit notes from `stripe.credit_notes`, kept the ones that match the filters.",
    filtersLabel: "Filters",
    filters: ["Created 1–30 Nov 2026", "Status is issued", "Currency is USD"],
    query: { title: "Query", language: "SQL", code: "select reason, sum(amount) from stripe.credit_notes group by reason" },
  },
  source: "Stripe · synced 09:12 · 61 of 61 notes read",
  askLabel: "Ask a follow-up",
  onAsk: () => {},
  actions: [
    { label: "Share link", appearance: "outline", mode: "neutral", onClick: () => {} },
    { label: "Save to board", appearance: "solid", mode: "primary", onClick: () => {} },
  ],
  ...overrides,
});

const base = (overrides = {}) => ({
  title: "Ask billing data",
  status: "Reads Stripe and QuickBooks",
  question: { content: "How much did we credit back to customers in November, and why?", timestamp: "09:14" },
  steps: [
    { label: "Read credit notes", status: "done", durationMs: 1200 },
    { label: "Group by reason", status: "done", durationMs: 2000 },
  ],
  lead: "Here is November by reason.",
  answer: answer(),
  context: { label: "Credit notes · November 2026", onRemove: () => {} },
  placeholder: "Ask a follow-up about credit notes",
  onSend: () => {},
  ...overrides,
});

describe("AskData", () => {
  test("renders the question, lead and the answer Card in order inside one Chat section", () => {
    const out = h(base());
    assert.equal(out.split("<section").length - 1, 1, "one section: Chat's");
    assert.ok(out.includes("Ask billing data"));
    const q = out.indexOf("How much did we credit back");
    const lead = out.indexOf("Here is November by reason.");
    const card = out.indexOf("Credits issued in November, by reason");
    assert.ok(q > -1 && q < lead && lead < card);
    assert.match(out, /<h3[^>]*>Credits issued in November, by reason<\/h3>/);
    assert.ok(out.includes("$18,420"));
    assert.ok(out.includes("61 credit notes · up 32%"));
  });

  test("rows are a BarList with their meta and formatted values", () => {
    const out = h(base());
    for (const label of ["Billing error", "Service outage, 12 Nov", "Goodwill", "Duplicate charge"]) assert.ok(out.includes(label));
    assert.ok(out.includes("22 notes"));
    assert.ok(out.includes("$7,860"));
  });

  test("the check row says the rows add up, and says so in words when they do not", () => {
    const ok = h(base());
    assert.ok(ok.includes("4 reasons add up to the total"));
    const bad = h(
      base({
        answer: answer({
          total: { label: "4 reasons add up to the total", value: 20000, mismatchLabel: "The reasons do not add up to the total" },
        }),
      }),
    );
    assert.ok(bad.includes("The reasons do not add up to the total"));
    assert.ok(!bad.includes("4 reasons add up to the total"));
    assert.ok(bad.includes("$20,000"));
  });

  test("method: inline code, filter Tags in a named list, query with Copy", () => {
    const out = h(base());
    assert.match(out, /<h4[^>]*>How this was worked out<\/h4>/);
    assert.match(out, /<code[^>]*>stripe\.credit_notes<\/code>/);
    assert.match(out, /<ul[^>]*aria-label="Filters"/);
    assert.ok(out.includes("Status is issued"));
    assert.ok(out.includes(">Query<"));
    assert.ok(out.includes(">SQL<"));
    assert.ok(out.includes("Copy"));
  });

  test("source, then Ask, Share link and Save to board; the footer can stack", () => {
    const out = h(base());
    assert.ok(out.includes("Stripe · synced 09:12 · 61 of 61 notes read"));
    const footer = out.slice(out.indexOf("<footer"));
    assert.ok(footer.indexOf("Ask a follow-up") < footer.indexOf("Share link"));
    assert.ok(footer.indexOf("Share link") < footer.indexOf("Save to board"));
    assert.match(out, /_stackFooter_/);
  });

  test("composer: context Tag and placeholder pass through to Chat", () => {
    const out = h(base());
    assert.ok(out.includes("Credit notes · November 2026"));
    assert.ok(out.includes('placeholder="Ask a follow-up about credit notes"'));
  });

  test("steps collapse into one row", () => {
    const out = h(base());
    assert.ok(out.includes("2 steps"));
    assert.match(out, /aria-expanded="false"/);
  });
});

describe("AskData Chat look", () => {
  test("runs Chat with the reading column, brand header and agent mark", () => {
    const out = h(base());
    assert.match(out, /_readingColumn_/);
    assert.match(out, /_headerBrand_/);
    assert.match(out, /_assistantMark_/);
    assert.doesNotMatch(out, /_statusDot_/);
  });
});
