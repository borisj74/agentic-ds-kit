/**
 * AgentCheckpoints: the rail, the replaced attempt, Rewind, the pager, empty and one step, the logic
 * and the contract. Server-rendered against the built kit (dist), so the first render is what these check.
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

let h;
let render;
let AgentCheckpoints;
let logic;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ AgentCheckpoints } = await import("../dist/ui/AgentCheckpoints/AgentCheckpoints.js"));
  logic = await import("../dist/ui/AgentCheckpoints/agentCheckpoints.logic.js");
});

const A1 = {
  id: "a1",
  steps: [
    { id: "read", label: "Read last week digest", status: "done", duration: "0:11" },
    { id: "pull", label: "Pull invoice totals", status: "done", duration: "0:24" },
    { id: "draft", label: "Draft the summary", status: "running", timer: "0:18", sublabel: "write_file digest.md" },
    { id: "send", label: "Send to finance", status: "pending" },
  ],
};
const A1_STOPPED = {
  ...A1,
  steps: A1.steps.map((s) => (s.id === "draft" ? { ...s, status: "stopped", duration: "0:18", timer: undefined } : s.id === "send" ? { ...s, status: "stopped" } : s)),
};
const A2 = {
  id: "a2",
  branchFrom: "pull",
  steps: [
    { id: "rewrite", label: "Rewrite the opening", status: "running", timer: "0:09" },
    { id: "send2", label: "Send to finance", status: "pending" },
  ],
};
const A3 = { id: "a3", branchFrom: "rewrite", steps: [{ id: "shorten", label: "Shorten the opening", status: "running", timer: "0:02" }] };
const props = (attempts, extra = {}) => ({ title: "Weekly invoice digest", attempts, ...extra });

describe("AgentCheckpoints", () => {
  test("one attempt: a named section, an ordered rail, a Step 3 of 4 counter and the running step current", () => {
    const html = render(h(AgentCheckpoints, props([A1])));
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+)"/);
    assert.match(html, /<h3[^>]*>Weekly invoice digest<\/h3>/);
    assert.match(html, /aria-label="Step 3 of 4"[^>]*>3\/4</);
    assert.equal((html.match(/<li /g) ?? []).length, 4);
    assert.match(html, /<li[^>]*aria-current="step"[^>]*>(?:(?!<\/li>).)*Draft the summary/);
    assert.doesNotMatch(html, /Rewind here/, "no onRewind, no Rewind");
  });

  test("each step names its status in words; marks are aria-hidden", () => {
    const html = render(h(AgentCheckpoints, props([A1])));
    for (const word of [", Done", ", Running", ", Pending"]) assert.ok(html.includes(word), word);
    assert.ok(!/<svg(?![^>]*aria-hidden="true")/.test(html), "every icon is aria-hidden");
  });

  test("Rewind here shows on done and failed steps only, named with its step", () => {
    const failed = { id: "a1", steps: [...A1.steps.slice(0, 2), { id: "x", label: "Check totals", status: "failed" }] };
    const html = render(h(AgentCheckpoints, props([failed], { onRewind: () => {} })));
    assert.equal((html.match(/>Rewind here</g) ?? []).length, 3);
    const button = html.match(/<button[^>]*id="([^"]+-rewind-pull)"[^>]*>/);
    assert.ok(button, "Pull invoice totals has a Rewind button");
    assert.match(button[0], new RegExp(`aria-labelledby="${button[1]} [^"]+-label-pull"`));
    assert.match(button[0], /aria-expanded="false"/);
    assert.match(html, /id="[^"]+-label-pull"[^>]*>Pull invoice totals</);
  });

  test("after a rewind the replaced attempt hangs faded under its branch point, named for screen readers", () => {
    const html = render(h(AgentCheckpoints, props([A1_STOPPED, A2], { onRewind: () => {} })));
    assert.match(html, /<ol[^>]*aria-label="Attempt 1, replaced"/);
    assert.match(html, /Attempt 1 · left behind/);
    assert.match(html, /Attempt 2 · current/);
    const order = ["Read last week digest", "Pull invoice totals", "Draft the summary", "Rewrite the opening"].map((label) => html.indexOf(label));
    assert.deepEqual([...order].sort((a, b) => a - b), order, "rail order: prefix, replaced tail, new steps");
    const replaced = html.slice(html.indexOf("Attempt 1, replaced"), html.indexOf("Attempt 2 · current"));
    assert.doesNotMatch(replaced, /Rewind here/, "replaced steps cannot be rewound");
    assert.match(replaced, /0:18 · <span[^>]*>stopped</);
  });

  test("more than one attempt: the compact Pagination speaks in attempts", () => {
    const html = render(h(AgentCheckpoints, props([A1_STOPPED, A2])));
    assert.match(html, /<nav[^>]*aria-label="Attempts"/);
    assert.match(html, /Attempt 2 of 2/);
    assert.match(html, /aria-label="Previous attempt"/);
    assert.match(html, /aria-label="Next attempt"/);
    assert.doesNotMatch(html, /Step \d of/);
  });

  test("only the attempt the front one replaced is drawn; older ones stay in the pager", () => {
    const html = render(h(AgentCheckpoints, props([A1_STOPPED, A2, A3])));
    assert.match(html, /aria-label="Attempt 2, replaced"/);
    assert.doesNotMatch(html, /Attempt 1, replaced/);
    assert.doesNotMatch(html, /Draft the summary/);
    assert.match(html, /Attempt 3 of 3/);
  });

  test("attempt and defaultAttempt pick the attempt in front", () => {
    const first = render(h(AgentCheckpoints, props([A1_STOPPED, A2], { attempt: 0 })));
    assert.match(first, /Attempt 1 of 2/);
    assert.doesNotMatch(first, /replaced|Rewrite the opening/);
    const uncontrolled = render(h(AgentCheckpoints, props([A1_STOPPED, A2], { defaultAttempt: 0 })));
    assert.match(uncontrolled, /Attempt 1 of 2/);
  });

  test("empty and one step", () => {
    const empty = render(h(AgentCheckpoints, props([])));
    assert.match(empty, /No checkpoints yet/);
    assert.doesNotMatch(empty, /<ol/);
    const one = render(h(AgentCheckpoints, props([{ id: "a1", steps: [A1.steps[0]] }])));
    assert.equal((one.match(/<li /g) ?? []).length, 1);
    assert.match(one, /1\/1/);
  });

  test("failed shows its word; pending says Pending", () => {
    const html = render(h(AgentCheckpoints, props([{ id: "a1", steps: [{ id: "f", label: "Rewrite the opening", status: "failed", sublabel: "Could not parse two invoice rows" }, A1.steps[3]] }])));
    assert.match(html, />Failed</);
    assert.match(html, />Pending</);
    assert.match(html, /Could not parse two invoice rows/);
  });
});

describe("agentCheckpoints.logic", () => {
  test("lineage follows each branch point", () => {
    assert.deepEqual(logic.lineage([A1, A2, A3], 2).map((s) => s.id), ["read", "pull", "rewrite", "shorten"]);
    assert.deepEqual(logic.lineage([A1, A2], 1).map((s) => s.id), ["read", "pull", "rewrite", "send2"]);
  });

  test("attemptView returns the replaced tail and its number", () => {
    const view = logic.attemptView([A1, A2], 1);
    assert.equal(view.branchId, "pull");
    assert.equal(view.replacedNumber, 1);
    assert.deepEqual(view.replaced.map((s) => s.id), ["draft", "send"]);
    assert.deepEqual(logic.attemptView([A1, A2], 0).replaced, []);
    assert.deepEqual(logic.attemptView([], 0), { rows: [], replaced: [] });
  });

  test("clampAttempt, canRewind, progressOf", () => {
    assert.equal(logic.clampAttempt(undefined, 3), 2);
    assert.equal(logic.clampAttempt(9, 3), 2);
    assert.equal(logic.clampAttempt(-1, 3), 0);
    assert.equal(logic.clampAttempt(undefined, 0), 0);
    assert.equal(logic.canRewind("done"), true);
    assert.equal(logic.canRewind("failed"), true);
    assert.equal(logic.canRewind("running"), false);
    assert.deepEqual(logic.progressOf(A1.steps), { current: 3, total: 4 });
  });
});

describe("contract", () => {
  test("status is a closed enum of five, and props match the approved set", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/agentcheckpoints.json", import.meta.url), "utf8"));
    assert.deepEqual(Object.keys(contract.props).sort(), ["attempt", "attempts", "defaultAttempt", "icon", "onAttemptChange", "onRewind", "tag", "title"]);
    assert.match(contract.props.attempts.note, /"done" \| "running" \| "failed" \| "stopped" \| "pending"/);
  });

  test("list_components returns it as an organism", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "agentcheckpoints");
    assert.equal(row?.name, "AgentCheckpoints");
    assert.equal(row.level, "organism");
  });
});
