/**
 * AgentSteering, polished to the picked Paper board: the composer and quick steers group together,
 * quick steers are soft so they read apart from Pause and Stop, the placeholder names the run,
 * and the running status has no shimmer (the live dot says it).
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let React;
let renderToStaticMarkup;
let AgentSteering;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentSteering } = await import("../dist/ui/AgentSteering/AgentSteering.js"));
});

const noop = () => {};
const SUGGESTIONS = ["Focus on refunds", "Skip the docs", "Smaller PRs"];
const html = (props) =>
  renderToStaticMarkup(React.createElement(AgentSteering, { name: "Billing refactor", onSteer: noop, onPause: noop, onStop: noop, ...props }));
const buttonClass = (out, label) =>
  [...out.matchAll(/<button[^>]*class="([^"]*)"[^>]*>(.*?)<\/button>/gs)].find(([, , inner]) => inner.replace(/<[^>]+>/g, "").trim() === label)?.[1];

describe("AgentSteering polish", () => {
  test("quick steers are soft neutral sm; Pause stays outline neutral and Stop outline danger", () => {
    const out = html({ suggestions: SUGGESTIONS });
    for (const label of SUGGESTIONS) {
      const cls = buttonClass(out, label);
      assert.ok(cls, `${label} renders`);
      assert.match(cls, /_soft_/);
      assert.match(cls, /_neutral_/);
      assert.match(cls, /_sm_/);
    }
    assert.match(buttonClass(out, "Pause"), /_outline_.*_neutral_|_neutral_.*_outline_/);
    assert.match(buttonClass(out, "Stop"), /_outline_.*_danger_|_danger_.*_outline_/);
  });

  test("the composer and the quick steers share one group", () => {
    const out = html({ suggestions: SUGGESTIONS });
    const group = out.match(/<div class="[^"]*_steerGroup_[^"]*">(.*?)<\/ul><\/div>/s)?.[1] ?? "";
    assert.match(group, /<form/);
    assert.match(group, /aria-label="Quick steers"/);
  });

  test("the running placeholder names the run instead of repeating a quick steer", () => {
    assert.match(html({ suggestions: SUGGESTIONS }), /placeholder="Redirect Billing refactor"/);
    assert.match(html({ applied: "focus on refunds · 14:03" }), /placeholder="Steer again…"/);
    assert.match(html({ status: "paused" }), /placeholder="Add a note before resuming…"/);
  });

  test("the agent mark is a bare icon with no pill, in all three agent cards", () => {
    assert.match(html({}), /_agentIcon_/);
    for (const card of ["AgentSteering", "AgentMonitor", "AgentLanes"]) {
      const css = readFileSync(new URL(`../ui/${card}/${card}.module.css`, import.meta.url), "utf8");
      const rule = css.match(/\.agentIcon\s*\{([^}]*)\}/)?.[1];
      assert.ok(rule, `${card} has .agentIcon`);
      assert.doesNotMatch(rule, /background-color|border:|border-radius/, `${card} mark has no pill`);
      assert.match(rule, /color:\s*var\(--text-fg-subtle\)/, `${card} mark is text-fg-subtle`);
    }
  });

  test("Pause has no tooltip: its note is in the footer", () => {
    const out = html({ pauseNote: "Pause finishes step 6 first" });
    assert.doesNotMatch(out, /role="tooltip"/);
    assert.equal((out.match(/Pause finishes step 6 first/g) ?? []).length, 1, "the note is said once");
  });
});
