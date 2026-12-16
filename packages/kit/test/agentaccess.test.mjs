/**
 * AgentAccess: the head, the Systems and data ledger with a row that opens in place to its rules
 * (sm fields, changed dots with a hidden Edited), This week, Access history, and the foot save card
 * whose Save changes is the one solid primary. SSR render through the CSS stub. Runs against the
 * built kit (dist).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

const systems = [
  { id: "ledger", name: "Northwind Ledger", account: "northwind-ltd", scope: "draft", summary: ["Drafts write-offs under ", { mono: "$50" }, "."] },
  {
    id: "stripe",
    name: "Stripe",
    account: "northwind-billing",
    scope: "act",
    summary: "Refunds up to $250 each.",
    rules: [
      [
        "It refunds up to",
        { kind: "currency", id: "refund", ariaLabel: "Most it refunds at once", value: 300, changed: true },
        "each and",
        { kind: "currency", id: "daily", ariaLabel: "Most it refunds a day", value: 2000 },
        "a day.",
      ],
      [
        "On a disputed invoice it",
        { kind: "select", id: "dispute", ariaLabel: "What it does on a disputed invoice", value: "always", changed: true, options: [{ value: "always", label: "always asks" }] },
        "first.",
      ],
    ],
    usage: { value: 9, label: [{ mono: "$180" }, " of ", { mono: "$2,000" }, " today"] },
  },
  { id: "hubspot", name: "HubSpot", scope: "read", status: "error", summary: "Reads contacts." },
];

const activity = [
  { id: "a", state: "blocked", time: "today 08:57", text: "A $640.00 refund", detail: "Stripe · over the limit" },
  { id: "b", time: "09:40", text: "Drafted JE-3318" },
];
const history = [{ id: "h", text: "Refund limit $100 → $250", who: "Priya Shah", detail: "Stripe", date: "02 Dec" }];

let React;
let renderToStaticMarkup;
let AgentAccess;
let logic;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentAccess } = await import("../dist/ui/AgentAccess/AgentAccess.js"));
  logic = await import("../dist/ui/AgentAccess/agentAccess.logic.js");
});

function render(props = {}) {
  return renderToStaticMarkup(
    React.createElement(AgentAccess, {
      name: "Collections agent",
      badge: "Active",
      headline: ["Can move up to ", { mono: "$2,000" }, " a day."],
      meta: "3 systems",
      onRevokeAll() {},
      onAddConnection() {},
      systems,
      onScopeChange() {},
      onFieldChange() {},
      onRevoke() {},
      activity,
      activityMeta: "18 actions · 1 blocked",
      history,
      unsavedDetail: "Stripe: refunds up to $300 each (was $250)",
      savedAt: "02 Dec by Priya Shah",
      onSave() {},
      onDiscard() {},
      ...props,
    }),
  );
}

const count = (text, re) => (text.match(re) ?? []).length;

describe("AgentAccess logic", () => {
  test("initials, changed counts, the unsaved line and search", () => {
    assert.equal(logic.initialsOf("Northwind Ledger"), "NL");
    assert.equal(logic.initialsOf("Stripe"), "St");
    assert.equal(logic.initialsOf("Gmail", "Gm"), "Gm");
    assert.equal(logic.changedCount(systems[1]), 2);
    assert.equal(logic.totalChanged(systems), 2);
    assert.equal(logic.unsavedLine(1), "1 unsaved change");
    assert.equal(logic.unsavedLine(2), "2 unsaved changes");
    assert.deepEqual(logic.filterSystems(systems, "billing").map((system) => system.id), ["stripe"]);
    assert.equal(logic.filterSystems(systems, " ").length, 3);
  });
});

describe("AgentAccess render", () => {
  test("a section named by its h2 headline, with mono amounts, the Active badge and both head actions", () => {
    const html = render();
    const id = html.match(/<section[^>]*aria-labelledby="([^"]+)"/)[1];
    assert.match(html, new RegExp(`<h2 id="${id}"[^>]*>Can move up to <span[^>]*>\\$2,000</span> a day\\.</h2>`));
    assert.ok(html.includes(">Active<"));
    assert.ok(html.includes(">Revoke all access<"));
    assert.ok(html.includes(">Add connection<"));
  });

  test("the first row with rules starts open: Read / Draft / Act, sm fields without steppers, Meter and Revoke", () => {
    const html = render();
    assert.match(html, /aria-label="Stripe rules"[^>]*aria-expanded="true"|aria-expanded="true"[^>]*aria-label="Stripe rules"/);
    assert.ok(html.includes('role="radiogroup"'));
    assert.ok(html.includes('aria-label="Stripe scope"'));
    for (const label of ["Most it refunds at once", "Most it refunds a day", "What it does on a disputed invoice"]) assert.ok(html.includes(`aria-label="${label}"`), label);
    assert.ok(!html.includes("Increase value"));
    assert.ok(html.includes('role="progressbar"'));
    assert.ok(html.includes("Open below · 2 unsaved changes"));
    assert.ok(html.includes(">Revoke<"));
  });

  test("closed rows say their scope in words and keep their region inert; the column head is hidden", () => {
    const html = render();
    assert.match(html, /aria-label="Northwind Ledger rules"[^>]*aria-expanded="false"|aria-expanded="false"[^>]*aria-label="Northwind Ledger rules"/);
    assert.ok(html.includes("Scope: </span>Draft"));
    assert.match(html, /aria-hidden="true"><span>System<\/span>/);
    assert.ok(html.includes(", not connected"));
  });

  test("changed fields get an aria-hidden dot and a hidden Edited", () => {
    const html = render();
    assert.equal(count(html, />Edited</g), 2);
  });

  test("This week leads flagged rows with a Badge; Access history is a ListView", () => {
    const html = render();
    assert.ok(html.includes(">Blocked<"));
    assert.ok(html.includes("18 actions · 1 blocked"));
    assert.ok(html.includes('aria-label="Access history"'));
    assert.ok(html.includes("Priya Shah · Stripe"));
  });

  test("the save card is a named region with a polite status, and Save changes is the one solid primary", () => {
    const html = render();
    assert.ok(html.includes('role="region" aria-label="Save changes"'));
    assert.match(html, /role="status" aria-live="polite">2 unsaved changes</);
    assert.ok(html.includes("Stripe: refunds up to $300 each (was $250) · last saved 02 Dec by Priya Shah"));
    assert.ok(html.indexOf(">Discard<") < html.indexOf(">Save changes<"));
    assert.equal(count(html, /_solid_\w+ _primary_/g), 1);
  });

  test("no unsaved changes, no save card", () => {
    const clean = systems.map((system) => ({ ...system, rules: system.rules?.map((parts) => parts.map((part) => (typeof part === "string" ? part : { ...part, changed: false }))) }));
    assert.ok(!render({ systems: clean }).includes(">Save changes<"));
  });

  test("loading is aria-busy", () => {
    assert.match(render({ loading: true }), /<section[^>]*aria-busy="true"/);
  });
});

describe("AgentAccess catalog", () => {
  test("contract and index entry are a block in Agents; it is exported", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/agentaccess.json", import.meta.url), "utf8"));
    assert.equal(contract.kind, "block");
    assert.equal(contract.category, "Agents");
    const index = JSON.parse(readFileSync(new URL("../contracts/index.json", import.meta.url), "utf8"));
    assert.equal(index.find((entry) => entry.id === "agentaccess")?.level, "block");
    const entry = readFileSync(new URL("../src/index.ts", import.meta.url), "utf8");
    assert.ok(entry.includes('export * from "../ui/AgentAccess";'));
  });

  test("list_components and get_component return it as a block", async () => {
    const { listComponents, getComponent } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "agentaccess");
    assert.equal(row?.name, "AgentAccess");
    assert.equal(row.kind, "block");
    assert.equal(getComponent("AgentAccess").component.id, "agentaccess");
  });

  test("no raw hex in the block's CSS", () => {
    const css = readFileSync(new URL("../ui/AgentAccess/AgentAccess.module.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  });
});
