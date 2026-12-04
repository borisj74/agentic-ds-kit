/**
 * ParallelAttempts: the three statuses, progress as text, who can be picked, the picked layout, the
 * button variants (agent-card rules), a silent first load, reduced motion, the logic and the contract.
 * Server-rendered against the built kit (dist), so the first render is what these check.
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
let ParallelAttempts;
let logic;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ ParallelAttempts } = await import("../dist/ui/ParallelAttempts/ParallelAttempts.js"));
  logic = await import("../dist/ui/ParallelAttempts/parallelAttempts.logic.js");
});

const kitRoot = new URL("..", import.meta.url);
const css = readFileSync(new URL("ui/ParallelAttempts/ParallelAttempts.module.css", kitRoot), "utf8");
const source = readFileSync(new URL("ui/ParallelAttempts/ParallelAttempts.tsx", kitRoot), "utf8");
const contract = JSON.parse(readFileSync(new URL("contracts/parallelattempts.json", kitRoot), "utf8"));
const index = JSON.parse(readFileSync(new URL("contracts/index.json", kitRoot), "utf8"));

const noop = () => {};
const ATTEMPTS = [
  { id: "opus", label: "Opus 5.5", model: "claude-opus-5-5", status: "done", summary: "Churn rose 2 points.", cost: "$0.42", duration: "0:48" },
  { id: "sonnet", label: "Sonnet 5.5", status: "running", progress: 61.6 },
  { id: "haiku", label: "Haiku 5.5", status: "failed", summary: "Could not read the table.", cost: "$0.01" },
];
const view = (props = {}) => render(h(ParallelAttempts, { title: "Summarise the report", attempts: ATTEMPTS, onPick: noop, ...props }));
const item = (html, id) => html.match(new RegExp(`<li[^>]*data-attempt="${id}"[^>]*>.*?</li>`, "s"))?.[0] ?? "";
const buttonLabels = (html) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/gs)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
const buttonClass = (html, label) => [...html.matchAll(/<button[^>]*class="([^"]*)"[^>]*>(.*?)<\/button>/gs)].find(([, , inner]) => inner.replace(/<[^>]+>/g, "").trim() === label)?.[1] ?? "";
/** The ids a button's aria-labelledby names, resolved to their text. */
const nameOf = (html, label, scope = html) => {
  const tag = [...scope.matchAll(/<button[^>]*>(.*?)<\/button>/gs)].find(([, inner]) => inner.replace(/<[^>]+>/g, "").trim() === label)?.[0] ?? "";
  const ids = tag.match(/aria-labelledby="([^"]+)"/)?.[1].split(" ") ?? [];
  return ids.map((id) => (html.match(new RegExp(`id="${id}"[^>]*>(.*?)</(?:button|h4)>`, "s"))?.[1] ?? "").replace(/<[^>]+>/g, "").trim()).join(" ");
};
const solidPrimaries = (html) => (html.match(/_solid_\w+ _primary_/g) ?? []).length;

describe("ParallelAttempts: attempts", () => {
  test("a section named by the h3; each attempt is a list item named by its h4", () => {
    const html = view();
    const titleId = html.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
    assert.ok(titleId);
    assert.match(html, new RegExp(`<h3 id="${titleId}"[^>]*>Summarise the report</h3>`));
    const labelledBy = item(html, "opus").match(/aria-labelledby="([^"]+)"/)?.[1];
    assert.match(html, new RegExp(`<h4 id="${labelledBy}"[^>]*>Opus 5.5</h4>`));
    assert.equal((html.match(/<li /g) ?? []).length, 3);
  });

  test("status is a word with an aria-hidden mark: Running, Done, Failed", () => {
    const html = view();
    assert.match(item(html, "opus"), /Done/);
    assert.match(item(html, "sonnet"), /Running/);
    assert.match(item(html, "haiku"), /Failed/);
    for (const id of ["opus", "sonnet", "haiku"]) assert.match(item(html, id), /<svg[^>]*aria-hidden="true"/);
  });

  test("running shows progress as whole-percent text, never a bar", () => {
    const html = view();
    assert.match(item(html, "sonnet"), />62%</);
    assert.doesNotMatch(html, /role="progressbar"/);
    assert.doesNotMatch(item(html, "opus"), /%</, "no progress once settled");
  });

  test("model, summary and the cost · duration line", () => {
    const opus = item(view(), "opus");
    assert.match(opus, /claude-opus-5-5/);
    assert.match(opus, /Churn rose 2 points\./);
    assert.match(opus, /\$0\.42 · 0:48/);
  });

  test("Use this one only on done attempts, named with the attempt", () => {
    const html = view();
    assert.equal(nameOf(html, "Use this one", item(html, "opus")), "Use this one Opus 5.5");
    assert.doesNotMatch(item(html, "sonnet"), /Use this one/);
    assert.doesNotMatch(item(html, "haiku"), /Use this one/);
  });

  test("Discard only with onDiscard, on settled attempts, named with the attempt", () => {
    assert.doesNotMatch(view(), /Discard/);
    const html = view({ onDiscard: noop });
    assert.equal(nameOf(html, "Discard", item(html, "opus")), "Discard Opus 5.5");
    assert.equal(nameOf(html, "Discard", item(html, "haiku")), "Discard Haiku 5.5");
    assert.doesNotMatch(item(html, "sonnet"), /Discard/);
  });

  test("agent-card buttons: Use this one outline neutral sm, Discard ghost neutral sm, no solid primary", () => {
    const html = view({ onDiscard: noop });
    for (const part of ["outline", "neutral", "sm"]) assert.match(buttonClass(html, "Use this one"), new RegExp(`_${part}_`));
    for (const part of ["ghost", "neutral", "sm"]) assert.match(buttonClass(html, "Discard"), new RegExp(`_${part}_`));
    assert.equal(solidPrimaries(html), 0);
  });

  test("one row per attempt, all open before a pick; no column grid", () => {
    const html = view();
    assert.doesNotMatch(html, /--attempt-columns/);
    for (const id of ["opus", "sonnet", "haiku"]) assert.match(item(html, id), /^<li[^>]*class="[^"]*_glide_[^"]*_glideOpen_/);
  });

  test("the summary is the live step while running (one line), the result once settled", () => {
    const html = view({ attempts: ATTEMPTS.map((a) => (a.id === "sonnet" ? { ...a, summary: "Reading the report" } : a)) });
    assert.match(item(html, "sonnet"), /<p class="[^"]*" data-live="">Reading the report<\/p>/);
    assert.match(item(html, "opus"), /<p class="[^"]*">Churn rose 2 points\.<\/p>/);
    assert.match(css, /\.summary\[data-live\]\s*\{\s*-webkit-line-clamp: 1;/);
  });

  test("no header tile: an optional bare icon before the title", () => {
    assert.doesNotMatch(view(), /<header[^>]*>\s*<svg/);
    assert.match(view({ icon: "Sparkles" }), /<header[^>]*><svg[^>]*aria-hidden="true"/);
  });
});

describe("ParallelAttempts: picked", () => {
  test("the winner shows Picked and Undo; the others fold into one closed line", () => {
    const html = view({ defaultPicked: "opus" });
    const winner = item(html, "opus");
    assert.match(winner, /data-role="winner"/);
    assert.match(winner, /_glideOpen_/, "the winner keeps its row");
    assert.ok(html.indexOf('data-attempt="opus"') < html.indexOf('data-attempt="sonnet"'), "rows keep their order");
    assert.match(winner, />Picked</);
    assert.match(winner, />Undo</);
    assert.doesNotMatch(winner, /Use this one/);
    assert.ok(buttonLabels(html).includes("2 other attempts"));
    assert.match(html, /aria-expanded="false"/);
    const controls = html.match(/aria-controls="([^"]+)"/)?.[1].split(" ") ?? [];
    assert.equal(controls.length, 2, "names both folded rows");
    for (const id of controls) {
      const row = html.match(new RegExp(`<li id="${id}"[^>]*>`))?.[0] ?? "";
      assert.match(row, /data-role="other"/);
      assert.match(row, /_glide_/);
      assert.doesNotMatch(row, /_glideOpen_/);
    }
  });

  test("folded others sit faded and keep Use this one to pick again", () => {
    const html = view({ defaultPicked: "opus", attempts: ATTEMPTS.map((a) => (a.id === "sonnet" ? { ...a, status: "done" } : a)) });
    assert.match(html, /<ul class="[^"]*_faded_/);
    assert.match(item(html, "sonnet"), /data-role="other"/);
    assert.equal(nameOf(html, "Use this one", item(html, "sonnet")), "Use this one Sonnet 5.5");
  });

  test("Undo is ghost neutral sm; still no solid primary", () => {
    const html = view({ defaultPicked: "opus" });
    for (const part of ["ghost", "neutral", "sm"]) assert.match(buttonClass(html, "Undo"), new RegExp(`_${part}_`));
    for (const part of ["ghost", "neutral", "sm"]) assert.match(buttonClass(html, "2 other attempts"), new RegExp(`_${part}_`));
    assert.equal(solidPrimaries(html), 0);
  });

  test("one other attempt reads singular", () => {
    const html = render(h(ParallelAttempts, { title: "t", attempts: ATTEMPTS.slice(0, 2), defaultPicked: "opus", onPick: noop }));
    assert.ok(buttonLabels(html).includes("1 other attempt"));
  });

  test("controlled picked wins over defaultPicked; a pick of a running or unknown attempt shows none", () => {
    assert.match(item(view({ picked: null, defaultPicked: "opus" }), "opus"), /data-role="open"/);
    assert.match(item(view({ picked: "sonnet" }), "sonnet"), /data-role="open"/);
    assert.match(item(view({ picked: "nope" }), "opus"), /data-role="open"/);
    assert.equal(logic.resolvePicked(ATTEMPTS, "opus"), "opus");
    assert.equal(logic.resolvePicked(ATTEMPTS, "haiku"), null);
  });
});

describe("ParallelAttempts: first load and motion", () => {
  test("one polite live region, empty on first load, picked or not", () => {
    for (const html of [view(), view({ defaultPicked: "opus" })]) {
      assert.equal((html.match(/role="status"/g) ?? []).length, 1);
      assert.match(html, /<span[^>]*role="status"[^>]*><\/span>/);
    }
  });

  test("first load draws nothing and marks no first finisher", () => {
    const html = view();
    assert.doesNotMatch(html, /_strokeDraw_/);
    assert.doesNotMatch(html, /data-first/);
    assert.doesNotMatch(html, /_fadeIn_/);
  });

  test("words come from KitLabels", () => {
    for (const key of ["useThisOne", "attemptPicked", "attemptFirst", "otherAttempts", "discard", "undo", "showLess", "running", "runDone", "runFailed"]) {
      assert.match(source, new RegExp(`labels\\.${key}`), key);
    }
  });

  test("motion uses the shared classes and tokens; reduced motion turns the fade off", () => {
    assert.match(source, /motion\.strokeDraw/);
    assert.match(source, /motion\.glide\b/);
    assert.match(source, /motion\.fadeIn/);
    assert.match(css, /opacity: var\(--opacity-400\)/);
    assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.row\s*\{\s*transition: none;/);
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  });

  test("status sits with cost and time under the summary, so it lines up down the rows; actions take the only other column", () => {
    assert.match(css, /\.row\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\) auto;/);
    assert.doesNotMatch(css, /\.side\b/);
    assert.match(source, /<p className=\{styles\.state\}[\s\S]*?className=\{styles\.meta\}[\s\S]*?<\/p>/);
  });

  test("below 40rem (--grid-breakpoint-sm) each row stacks, by the card's own width", () => {
    assert.match(css, /container: parallel-attempts \/ inline-size/);
    assert.match(css, /@container parallel-attempts \(max-width: 40rem\)\s*\{\s*\.row\s*\{\s*grid-template-columns: minmax\(0, 1fr\);\s*\}\s*\.actions\s*\{\s*justify-content: flex-start;/);
  });
});

describe("ParallelAttempts: logic", () => {
  const words = { done: "Done", failed: "Failed", picked: "Picked" };

  test("first finisher: the first in display order that changed to done; kept once set", () => {
    assert.equal(logic.nextFirst(null, ATTEMPTS, new Set(["haiku", "opus"])), "opus");
    assert.equal(logic.nextFirst(null, ATTEMPTS, new Set(["haiku"])), null, "a failure is never first");
    assert.equal(logic.nextFirst("opus", ATTEMPTS, new Set(["sonnet"])), "opus");
    assert.equal(logic.nextFirst("gone", ATTEMPTS, new Set()), null);
  });

  test("announces finished and failed only, never running", () => {
    assert.equal(logic.settledAnnouncement(ATTEMPTS, new Set(["opus", "haiku", "sonnet"]), words), "Opus 5.5: Done. Haiku 5.5: Failed");
    assert.equal(logic.settledAnnouncement(ATTEMPTS, new Set(), words), "");
    assert.equal(logic.pickedAnnouncement(ATTEMPTS, "opus", words), "Opus 5.5: Picked");
    assert.equal(logic.pickedAnnouncement(ATTEMPTS, null, words), "");
  });

  test("progress text clamps and rounds; meta joins what is given", () => {
    assert.equal(logic.progressText({ status: "running", progress: 140 }), "100%");
    assert.equal(logic.progressText({ status: "running", progress: -3 }), "0%");
    assert.equal(logic.progressText({ status: "running" }), undefined);
    assert.equal(logic.progressText({ status: "done", progress: 100 }), undefined);
    assert.equal(logic.metaText({ cost: "$1" }), "$1");
    assert.equal(logic.metaText({}), undefined);
  });
});

describe("ParallelAttempts: contract", () => {
  test("props are the approved list; status has no picked", () => {
    assert.deepEqual(Object.keys(contract.props), ["title", "icon", "attempts", "picked", "defaultPicked", "onPick", "onDiscard"]);
    assert.equal(contract.props.title.required, true);
    assert.equal(contract.props.onPick.required, true);
    assert.match(contract.props.attempts.note, /status: "running" \| "done" \| "failed"/);
  });

  test("an organism in the index, composing kit pieces", () => {
    const row = index.find((entry) => entry.id === "parallelattempts");
    assert.equal(row?.level, "organism");
    assert.equal(row?.path, "contracts/parallelattempts.json");
    assert.deepEqual(contract.contains, ["badge", "button", "shimmertext"]);
  });
});
