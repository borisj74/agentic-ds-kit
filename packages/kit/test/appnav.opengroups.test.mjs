/**
 * AppNav openGroups: a controlled open set lets any number of groups stay open. Without it the nav
 * stays an accordion. Runs against the built kit (dist); `npm test` builds first. CSS imports are
 * stubbed, and next/link renders as a plain anchor.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier === "next/link") return { url: ${JSON.stringify(new URL("./fixtures/next-link.mjs", import.meta.url).href)}, shortCircuit: true };
  return next(specifier, context);
}
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let h;
let render;
let AppNav;
let toggleOpenGroup;

const GROUPS = [
  { label: "Docs", items: [{ href: "/start", label: "Start here" }] },
  { label: "Components", items: [{ href: "/components/button", label: "Button", active: true }] },
  { label: "Blocks", items: [{ href: "/blocks/plans", label: "Plans" }] },
];

function expanded(html) {
  return [...html.matchAll(/<button[^>]*aria-expanded="(true|false)"[^>]*>.*?<span[^>]*>([^<]+)<\/span>/g)].map(
    (match) => [match[2], match[1] === "true"],
  );
}

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ AppNav, toggleOpenGroup } = await import("../dist/ui/AppNav/AppNav.js"));
});

describe("AppNav openGroups", () => {
  test("without openGroups only the group holding the active page is open", () => {
    const html = render(h(AppNav, { groups: GROUPS }));
    assert.deepEqual(expanded(html), [
      ["Docs", false],
      ["Components", true],
      ["Blocks", false],
    ]);
  });

  test("openGroups opens every listed group at once", () => {
    const html = render(h(AppNav, { groups: GROUPS, openGroups: ["Docs", "Blocks"], onOpenGroupsChange: () => {} }));
    assert.deepEqual(expanded(html), [
      ["Docs", true],
      ["Components", false],
      ["Blocks", true],
    ]);
  });

  test("openGroups with every label keeps all groups open", () => {
    const all = GROUPS.map((group) => group.label);
    const html = render(h(AppNav, { groups: GROUPS, openGroups: all, onOpenGroupsChange: () => {} }));
    assert.ok(expanded(html).every(([, open]) => open));
  });

  test("toggling closes an open group and leaves the others open", () => {
    const order = GROUPS.map((group) => group.label);
    assert.deepEqual(toggleOpenGroup(order, "Components", order), ["Docs", "Blocks"]);
  });

  test("toggling opens a closed group in nav order", () => {
    const order = GROUPS.map((group) => group.label);
    assert.deepEqual(toggleOpenGroup(["Blocks"], "Docs", order), ["Docs", "Blocks"]);
  });
});
