import assert from "node:assert/strict";
import test from "node:test";
import { diffSpecimenNode, diffTokens, evalPxCalc, expectedTokens, mixToColor, resolve, sameValue, typeSpecimen } from "./tokens-lib.mjs";

const CSS = `
:root {
  --color-slate-900: #0f172a;
  --color-slate-50: #f8fafc;
  --font-geist-sans: "Geist";
  --font-sans: var(--font-geist-sans, "Geist"), system-ui, sans-serif;
  --type-family-body: var(--font-sans);
  --text-fg: var(--color-slate-900);
  --text-primary: var(--text-fg);
  --bg-mix: color-mix(in srgb, #1e293b 50%, #0f172a);
  --space-2: 8px;
  --grid-breakpoint-md: 64rem;
  --type-size-body: 16px;
  --type-line-body: 24px;
  --type-weight-body: 400;
  --shadow-sm: 0 1px 2px rgb(0 0 0 / 10%);
}
:root[data-theme="dark"],
[data-theme="dark"] {
  --text-fg: var(--color-slate-50);
}
`;

test("resolve follows var chains and fallbacks", () => {
  assert.equal(resolve({ "--a": "var(--b)", "--b": "1px" }, "var(--a)"), "1px");
  assert.equal(resolve({}, "var(--missing, 2px)"), "2px");
});

test("color-mix becomes the hex CSS would compute", () => {
  assert.equal(mixToColor("color-mix(in srgb, #1E293B 50%, #0F172A)"), "#172033");
});

test("expectedTokens keeps semantic tokens, adds dark copies, keeps aliases", () => {
  const { tokens, excluded } = expectedTokens(CSS);
  const byName = Object.fromEntries(tokens.map((t) => [t.name, t]));
  assert.equal(byName["--color-slate-900"], undefined, "primitives stay out");
  assert.equal(byName["--text-fg"].value, "#0F172A");
  assert.equal(byName["--dark-text-fg"].value, "#F8FAFC");
  assert.equal(byName["--text-primary"].alias, "--text-fg");
  assert.equal(byName["--dark-text-primary"].alias, "--dark-text-fg");
  assert.equal(byName["--bg-mix"].value, "#172033");
  assert.equal(byName["--font-sans"].value, '"Geist"');
  assert.equal(byName["--grid-breakpoint-md"].value, "1024px");
  assert.equal(byName["--type-weight-body"].value, 400);
  assert.equal(byName["--space-2"].type, "spacing");
  assert.ok(excluded.some((e) => e.name === "--shadow-sm"), "shadows are listed as not synced");
  assert.ok(tokens.findIndex((t) => t.name === "--text-fg") < tokens.findIndex((t) => t.name === "--text-primary"), "alias after target");
});

test("diffTokens reports missing, extra and different by resolved value", () => {
  const { tokens } = expectedTokens(CSS);
  const paper = tokens
    .filter((t) => t.name !== "--space-2")
    .map((t) => ({ name: t.name, type: t.type, value: t.alias ? `var(${t.alias})` : t.value }));
  paper.find((t) => t.name === "--text-fg").value = "#000000";
  paper.push({ name: "--local-only", type: "color", value: "#FF0000" });
  const diff = diffTokens(tokens, paper);
  assert.deepEqual(diff.missing.map((t) => t.name), ["--space-2"]);
  assert.deepEqual(diff.extra.map((t) => t.name), ["--local-only"]);
  // Compared by resolved value, so the alias that points at --text-fg drifts with it.
  assert.deepEqual(diff.different.map((d) => d.name), ["--text-fg", "--text-primary"]);
});

test("sameValue tolerates hex rounding and quote style", () => {
  assert.ok(sameValue("color", "#172033", "#172034"));
  assert.ok(!sameValue("color", "#172033", "#182235"));
  assert.ok(sameValue("fontFamily", '"Geist"', "Geist"));
  assert.ok(sameValue("fontWeight", 550, "550"));
  assert.ok(sameValue("opacity", 0.08, "8%"), "Paper stores opacity as a percent");
  assert.ok(!sameValue("opacity", 0.08, "16%"));
  assert.ok(sameValue("spacing", "0", "0px"), "Paper stores 0 as 0px");
  assert.ok(!sameValue("spacing", "4px", "8px"));
});

test("type specimen fails on type drift and wrong token bindings", () => {
  const [body] = typeSpecimen(CSS);
  assert.equal(body.node, "type-size-body");
  assert.deepEqual(body.missing, ["letterSpacing"], "no tracking token for body");
  const paper = expectedTokens(CSS).tokens.map((t) => ({ name: t.name, value: t.alias ? `var(${t.alias})` : t.value }));
  const bound = {
    fontFamily: "var(--type-family-body)",
    fontSize: "var(--type-size-body)",
    fontWeight: "var(--type-weight-body)",
    lineHeight: "var(--type-line-body)",
  };
  assert.deepEqual(diffSpecimenNode(body, bound, paper), []);
  // Wrong value behind the right token.
  const drifted = paper.map((t) => (t.name === "--type-size-body" ? { ...t, value: "15px" } : t));
  assert.equal(diffSpecimenNode(body, bound, drifted).length, 1);
  // Right value, but a literal instead of the token.
  assert.equal(diffSpecimenNode(body, { ...bound, fontSize: "16px" }, paper).length, 1);
});

test("px-only calc() is evaluated, anything else is left alone", () => {
  assert.equal(evalPxCalc("calc((1px * 2) + (8px * 4) + 16px)"), "50px");
  assert.equal(evalPxCalc("calc(100% - 16px)"), null);
  assert.equal(evalPxCalc("calc(2px * 2px)"), null);
});
