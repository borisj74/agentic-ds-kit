/**
 * RedactionPreview: what leaves for a model or tool, masked by type. Logic (spans, masking,
 * locked types), SSR render through the CSS stub, one solid primary, resolved rows and the
 * callbacks. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

const payload = "Mail ana@acme.dev or bo@acme.dev, key k-123.";
const at = (value, type, from = 0) => {
  const start = payload.indexOf(value, from);
  return { start, end: start + value.length, type };
};
const spans = [at("ana@acme.dev", "email"), at("bo@acme.dev", "email"), at("k-123", "apiKey")];

let logic;
let React;
let renderToStaticMarkup;
let RedactionPreview;
let Button;
let Switch;

before(async () => {
  logic = await import("../dist/ui/RedactionPreview/redactionPreview.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ RedactionPreview } = await import("../dist/ui/RedactionPreview/RedactionPreview.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
  ({ Switch } = await import("../dist/ui/Switch/Switch.js"));
});

const base = { destination: "Claude", region: "EU", payload, spans };

function render(props) {
  return renderToStaticMarkup(React.createElement(RedactionPreview, { ...base, ...props }));
}

function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = RedactionPreview({ ...base, ...props });
      return out;
    }),
  );
  return out;
}

function findAll(node, type, hits = []) {
  if (!node || typeof node !== "object") return hits;
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, type, hits);
    return hits;
  }
  if (node.type === type) hits.push(node);
  findAll(node.props?.children, type, hits);
  // Slot props hold elements too (the footer's start and end).
  findAll(node.props?.start, type, hits);
  findAll(node.props?.end, type, hits);
  return hits;
}

const solidPrimaries = (html) => (html.match(/_solid_\w+ _primary_/g) ?? []).length;

describe("RedactionPreview logic", () => {
  test("masks by rule; locked types stay masked", () => {
    assert.equal(logic.maskedPayload(payload, spans), "Mail [Email] or [Email], key [API key].");
    assert.equal(logic.maskedPayload(payload, spans, { email: false, apiKey: false }), "Mail ana@acme.dev or bo@acme.dev, key [API key].");
    assert.equal(logic.maskedCount(payload, spans, { email: false }), 1);
  });

  test("placeholders use the label; keepLast keeps a tail, never for locked types", () => {
    assert.equal(logic.maskText("card", "4242 4242 4242 4242"), "[Card number]");
    assert.equal(logic.maskText("card", "4242 4242 4242 4242", { card: 4 }), "[Card number •••• 4242]");
    assert.equal(logic.maskText("apiKey", "k-123", { apiKey: 2 }), "[API key]");
    assert.equal(logic.maskText("ticketId", "T-9", {}, { ticketId: "Ticket" }), "[Ticket]");
  });

  test("counts per type, labels, overlaps dropped", () => {
    assert.deepEqual(logic.typeCounts(payload, spans), [{ type: "email", count: 2 }, { type: "apiKey", count: 1 }]);
    assert.equal(logic.typeLabel("apiKey"), "API key");
    assert.equal(logic.typeLabel("taxNumber"), "Tax number");
    assert.equal(logic.cleanSpans(payload, [spans[0], { ...spans[0], start: spans[0].start + 2 }]).length, 1);
  });
});

describe("RedactionPreview render", () => {
  test("a labelled Card: region Badge in the header, rules before the text, then Send", () => {
    const html = render({ onSend() {}, onCancel() {} });
    assert.match(html, /<article[^>]*aria-label="Sending to Claude"[^>]*>.*<h2[^>]*>Sending to Claude<\/h2>/s);
    for (const text of ["EU region", "Email", "API key", "Found in this message", "3 of 3 masked", "sent as ", "[Email]", "What Claude receives", "Send", "Cancel"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(html.indexOf("EU region") < html.indexOf("Found in this message"), "region sits in the header");
    assert.match(html, /<header class="[^"]*_header_[^"]*"><h2[^>]*>Sending to Claude<\/h2><span[^>]*_soft_[^>]*_neutral_[^>]*_sm_[^>]*>.*?EU region/s, "title row: h2, then Badge sm soft neutral at the end");
    assert.ok(html.indexOf("Found in this message") < html.indexOf("What Claude receives"), "rules come before the text");
    for (const gone of ["Mask before sending", "Locked on", "Sensitive values found", "values masked"]) {
      assert.ok(!html.includes(gone), gone);
    }
    assert.match(html, /aria-label="masked email"/);
    assert.match(html, /aria-pressed="false"/);
    assert.ok(!html.includes("ana@acme.dev"), "masked values are not in the markup");
    assert.equal(solidPrimaries(html), 1);
    assert.ok(!html.includes("go out unmasked"));
  });

  test("each rule: Switch named with its count, a visible label, a separate mono count", () => {
    const node = tree({});
    const switches = findAll(node, Switch);
    const email = switches.find((s) => s.props.ariaLabel === "Email (2)");
    assert.ok(email, "Switch keeps the name Email (2)");
    assert.equal(email.props.label, undefined, "the label is drawn beside it, not by Switch");
    const html = render({});
    assert.match(html, new RegExp(`<label[^>]*for="${email.props.id.replace(/[:]/g, "\\:")}"[^>]*>Email</label>`));
    assert.match(html, /aria-hidden="true">2<\/span>/);
  });

  test("a locked rule: disabled Switch, label at full strength, Lock and the short reason", () => {
    const html = render({});
    assert.ok(html.includes("Secrets stay masked, always"));
    assert.match(html, /lucide-lock/);
    const locked = findAll(tree({}), Switch).find((s) => s.props.ariaLabel === "API key (1)");
    assert.equal(locked.props.disabled, true);
    assert.ok(locked.props.describedBy.split(" ").length === 2, "described by its placeholder and the reason");
  });

  test("keepLast shows a real tail on the rule and in the text", () => {
    const card = "Card 4242 4242 4242 4242.";
    const html = renderToStaticMarkup(
      React.createElement(RedactionPreview, { destination: "Claude", payload: card, spans: [{ start: 5, end: 24, type: "card" }], keepLast: { card: 4 } }),
    );
    assert.ok(html.includes("[Card number •••• 4242]"));
  });

  test("first load is static: no crossfade class until a rule flips", () => {
    assert.ok(!/_swap_/.test(render({})));
  });

  test("an unmasked type is marked in words and raises a warning", () => {
    const html = render({ rules: { email: false } });
    assert.ok(html.includes("sent as written"));
    assert.ok(html.includes("1 of 3 masked"));
    assert.ok(html.includes("unmasked email: "));
    assert.ok(html.includes("Some values go out unmasked"));
    assert.ok(html.includes("2 values will reach Claude as written"));
  });

  test("sent and cancelled fold to one line", () => {
    const sent = render({ status: "sent" });
    assert.match(sent, /aria-label="Sent to Claude with 3 values masked"/);
    assert.equal(solidPrimaries(sent), 0);
    assert.ok(render({ status: "cancelled" }).includes("Not sent to Claude"));
  });

  test("error keeps the card, a danger Alert and Try again, with no solid primary", () => {
    const html = render({ status: "error", onSend() {} });
    assert.ok(html.includes("Couldn&#x27;t send. Nothing left the product.") || html.includes("Couldn't send. Nothing left the product."));
    assert.ok(html.includes("Try again"));
    assert.equal(solidPrimaries(html), 0);
  });
});

describe("RedactionPreview callbacks", () => {
  test("Send gets the masked payload; locked Switch is disabled; rules change", () => {
    const calls = [];
    const node = tree({ onSend: (masked) => calls.push(["send", masked]), onRulesChange: (r) => calls.push(["rules", r]) });
    findAll(node, Button).find((b) => b.props.children === "Send").props.onClick();
    const switches = findAll(node, Switch);
    assert.equal(switches.find((s) => s.props.ariaLabel.startsWith("API key")).props.disabled, true);
    switches.find((s) => s.props.ariaLabel.startsWith("Email")).props.onChange(false);
    assert.deepEqual(calls, [["send", "Mail [Email] or [Email], key [API key]."], ["rules", { email: false }]]);
  });
});

describe("RedactionPreview in the catalog (MCP)", () => {
  test("list_components returns it as an organism", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "redactionpreview");
    assert.equal(row?.name, "RedactionPreview");
    assert.equal(row.level, "organism");
  });
});
