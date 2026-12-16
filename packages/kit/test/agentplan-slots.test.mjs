/**
 * AgentPlan opt-in slots: headerEnd, band, lanes and footer. Each renders only when set, so a plan
 * without them keeps its markup. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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
let AgentPlan;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentPlan } = await import("../dist/ui/AgentPlan/AgentPlan.js"));
});

const STEPS = [
  { id: "a", label: "Map the routes", tool: "read_file", target: "src/app.ts" },
  { id: "b", label: "Add the store", tool: "bash", needsApproval: true },
];

function render(props) {
  return renderToStaticMarkup(React.createElement(AgentPlan, { title: "Plan", steps: STEPS, onChange() {}, ...props }));
}

describe("AgentPlan slots", () => {
  test("without slots the plan keeps its markup: Approval badge, no lanes, no slot footer", () => {
    const html = render({});
    assert.ok(html.includes("Approval"));
    assert.ok(!html.includes("Runs alone"));
    assert.ok(!html.includes("Waits for you"));
    assert.ok(!/_slotFooter_/.test(html));
    assert.ok(!/_band_/.test(html));
    assert.ok(!/_headerEnd_/.test(html));
  });

  test("headerEnd and band render their content", () => {
    const html = render({
      headerEnd: React.createElement("span", null, "DIAL"),
      band: React.createElement("span", null, "STRIP"),
    });
    assert.match(html, /_headerEnd_[^"]*">.*DIAL/s);
    assert.match(html, /_band_[^"]*">.*STRIP/s);
    // The band sits between the header and the steps.
    assert.ok(html.indexOf("STRIP") < html.indexOf("Map the routes"));
    assert.ok(html.indexOf("STRIP") > html.indexOf("Plan"));
  });

  test("lanes name each step and hide the Approval badge", () => {
    const html = render({ lanes: { a: "alone", b: "waits" } });
    assert.ok(html.includes("Runs alone"));
    assert.ok(html.includes("Waits for you"));
    assert.ok(!html.includes(">Approval<"));
    // Edit and Remove still follow each lane.
    assert.ok(html.indexOf("Runs alone") < html.indexOf("Edit step 2"));
  });

  test("footer replaces Accept and sits after Add step", () => {
    const html = render({ onAccept() {}, footer: React.createElement("span", null, "DECISION") });
    assert.ok(!html.includes("Accept plan"));
    assert.ok(html.indexOf("Add step") < html.indexOf("DECISION"));
    assert.match(html, /_slotFooter_/);
  });

  test("footer shows on a decided plan too, without Add step", () => {
    const html = render({ status: "accepted", footer: React.createElement("span", null, "OUTCOME") });
    assert.ok(html.includes("OUTCOME"));
    assert.ok(!html.includes("Add step"));
  });
});
