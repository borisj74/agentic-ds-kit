/**
 * DocsNav openGroups: a controlled open set lets any number of groups stay open. Without it the nav
 * stays an accordion. Runs against the built kit (dist); `npm test` builds first. CSS imports are
 * stubbed, and next/link renders as a plain anchor.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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
let DocsNav;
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
  ({ DocsNav, AppNav, toggleOpenGroup } = await import("../dist/ui/DocsNav/DocsNav.js"));
});

describe("DocsNav openGroups", () => {
  test("without openGroups only the group holding the active page is open", () => {
    const html = render(h(DocsNav, { groups: GROUPS }));
    assert.deepEqual(expanded(html), [
      ["Docs", false],
      ["Components", true],
      ["Blocks", false],
    ]);
  });

  test("openGroups opens every listed group at once", () => {
    const html = render(h(DocsNav, { groups: GROUPS, openGroups: ["Docs", "Blocks"], onOpenGroupsChange: () => {} }));
    assert.deepEqual(expanded(html), [
      ["Docs", true],
      ["Components", false],
      ["Blocks", true],
    ]);
  });

  test("openGroups with every label keeps all groups open", () => {
    const all = GROUPS.map((group) => group.label);
    const html = render(h(DocsNav, { groups: GROUPS, openGroups: all, onOpenGroupsChange: () => {} }));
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

describe("DocsNav rename and AppNav alias", () => {
  test("AppNav is a deprecated alias that renders exactly what DocsNav renders", () => {
    assert.equal(AppNav, DocsNav);
    const grouped = { title: "Kit", groups: GROUPS, "aria-label": "Docs" };
    assert.equal(render(h(AppNav, grouped)), render(h(DocsNav, grouped)));
    const flat = { items: [{ href: "/a", label: "A", active: true }, { href: "/b", label: "B" }] };
    assert.equal(render(h(AppNav, flat)), render(h(DocsNav, flat)));
  });

  test("the entry exports DocsNav and keeps AppNav", () => {
    const entry = readFileSync(new URL("../ui/DocsNav/index.ts", import.meta.url), "utf8");
    assert.match(entry, /export \{ DocsNav, AppNav \}/);
    assert.match(readFileSync(new URL("../ui/DocsNav/DocsNav.tsx", import.meta.url), "utf8"), /@deprecated[^\n]*\n\s*export const AppNav = DocsNav;/);
  });

  test("labelled nav, aria-current on the active link, toggles keep aria-expanded and aria-controls", () => {
    const html = render(h(DocsNav, { groups: GROUPS }));
    assert.match(html, /^<nav[^>]*aria-label="Application"/);
    assert.match(html, /<a[^>]*aria-current="page"[^>]*>Button<\/a>/);
    for (const [, attrs] of html.matchAll(/<button([^>]*)>/g)) {
      assert.match(attrs, /aria-expanded="(true|false)"/);
      assert.match(attrs, /aria-controls="[^"]+"/);
    }
    assert.match(html, /<span class="[^"]*" aria-hidden="true"><\/span>/, "the pill is aria-hidden");
  });
});

describe("DocsNav footerLinks", () => {
  test("left out, no footer renders", () => {
    const html = render(h(DocsNav, { groups: GROUPS }));
    assert.doesNotMatch(html, /<ul class="[^"]*footer/);
    assert.equal(html, render(h(DocsNav, { groups: GROUPS, footerLinks: [] })));
  });

  test("external links open a new tab and say so; others stay in the same tab", () => {
    const html = render(
      h(DocsNav, {
        groups: GROUPS,
        footerLinks: [
          { href: "https://github.com/acme/kit", label: "GitHub", external: true },
          { href: "/changes", label: "Changes" },
        ],
      }),
    );
    const github = html.match(/<a[^>]*href="https:\/\/github.com\/acme\/kit"[^>]*>.*?<\/a>/)?.[0] ?? "";
    assert.match(github, /target="_blank"/);
    assert.match(github, /rel="noopener noreferrer"/);
    assert.match(github, /\(opens in a new tab\)/);
    const changes = html.match(/<a[^>]*href="\/changes"[^>]*>.*?<\/a>/)?.[0] ?? "";
    assert.ok(changes, "internal footer link renders");
    assert.doesNotMatch(changes, /target=/);
  });
});

describe("DocsNav motion", () => {
  const css = readFileSync(new URL("../ui/DocsNav/DocsNav.module.css", import.meta.url), "utf8");
  const tokens = readFileSync(new URL("../lib/tokens.css", import.meta.url), "utf8");
  const reduced = (source) => {
    const start = source.indexOf("@media (prefers-reduced-motion: reduce)");
    assert.notEqual(start, -1);
    return source.slice(start, source.indexOf("\n}\n", start));
  };

  test("no deprecated --motion-fast / --motion-normal, and every duration is a motion token", () => {
    assert.doesNotMatch(css, /--motion-(fast|normal)\b/);
    for (const [, value] of css.matchAll(/transition(?:-duration)?:\s*([^;]+);/g)) {
      if (value.trim() === "none") continue;
      assert.match(value, /var\(--motion-(interaction|expand)-duration\)/, value);
      assert.doesNotMatch(value, /\d+m?s\b/, `no raw duration in ${value}`);
    }
  });

  test("rows never scale or move on press, so a click causes no jump", () => {
    assert.doesNotMatch(css, /--motion-press-scale|:active|transform: scale/);
    assert.doesNotMatch(css, /transition:[^;]*transform var\(--motion-interaction/);
  });

  test("groups do not animate until DocsNav has painted once", () => {
    assert.match(css, /\.nav:not\(:has\(> \.indicator\[data-settled\]\)\) :is\(\.accordion, \.accordionInner, \.chevron\) \{\s*transition: none;/);
    const tsx = readFileSync(new URL("../ui/DocsNav/DocsNav.tsx", import.meta.url), "utf8");
    assert.match(tsx, /requestAnimationFrame\(\(\) => pillRef\.current\?\.setAttribute\("data-settled", ""\)\)/);
  });

  test("groups fade on the expand tokens; the pill and hover fill are shared glide layers", () => {
    assert.match(css, /\.accordionInner \{[^}]*transition: opacity var\(--motion-expand-duration\) var\(--motion-expand-easing\);/);
    assert.match(css, /\.accordionInner:focus-within \{\s*opacity: 1;/, "a focused item is never hidden by the fade");
    const tsx = readFileSync(new URL("../ui/DocsNav/DocsNav.tsx", import.meta.url), "utf8");
    assert.match(tsx, /useGlide\(\{\s*containerRef: navRef,\s*layerRef: pillRef,/);
    assert.match(tsx, /useGlide\(\{ containerRef: navRef, layerRef: hoverRef, follow:/);
    assert.match(tsx, /'\[aria-current="page"\]'/, "the pill follows the current page");
    assert.match(tsx, /className=\{cx\(glideStyles\.layer, styles\.indicator\)\} aria-hidden="true"/);
    assert.doesNotMatch(tsx, /placePill|offsetTop/, "one shared glide, no local copy");
  });

  test("until the layers are live, .active and :hover paint the row's own fill", () => {
    assert.match(css, /\.active \{\s*background-color: var\(--docsnav-item-active-background/);
    assert.match(css, /\.nav\[data-glide\] \.active,\s*\.nav\[data-glide\] \.link:hover,/);
    assert.doesNotMatch(css, /anchor-name|position-anchor/);
    assert.doesNotMatch(css, /transition-property: top/, "no top/height glide any more");
  });

  test("reduced motion zeroes expand timing; hover fades keep their timing", () => {
    assert.match(reduced(tokens), /--motion-expand-duration: var\(--motion-duration-0\);/);
    assert.doesNotMatch(reduced(tokens), /--motion-interaction-duration/);
    const block = reduced(css);
    for (const selector of [".accordion", ".accordionInner", ".chevron"]) {
      assert.ok(block.includes(selector), `${selector} has no transition under reduced motion`);
    }
    const glide = readFileSync(new URL("../ui/shared/glide.module.css", import.meta.url), "utf8");
    assert.match(reduced(glide), /\.layer \{\s*transition: none;/, "the glide layers jump under reduced motion");
  });

  test("old --appnav-* overrides still apply through the alias chain", () => {
    for (const [, name] of css.matchAll(/var\(--docsnav-([a-z-]+),/g)) {
      assert.ok(css.includes(`var(--docsnav-${name}, var(--appnav-${name},`), name);
    }
  });
});

describe("DocsNav header icons and counts", () => {
  const Mark = (props) => h("svg", { "data-mark": "", ...props });
  const ICON_GROUPS = [
    {
      label: "Components",
      icon: Mark,
      items: [
        { href: "/components", label: "Overview" },
        {
          href: "/components?group=Forms",
          label: "Forms",
          icon: Mark,
          count: 2,
          items: [
            { href: "/components/input", label: "Input", active: true },
            { href: "/components/select", label: "Select" },
          ],
        },
      ],
    },
  ];

  test("left out, nothing changes: same markup as before", () => {
    const html = render(h(DocsNav, { groups: GROUPS }));
    assert.doesNotMatch(html, /data-mark|_headerIcon_|_headerMain_|_count_/);
  });

  test("icons sit left of group and subgroup labels, aria-hidden; leaves get none", () => {
    const html = render(h(DocsNav, { groups: ICON_GROUPS }));
    assert.equal((html.match(/data-mark/g) ?? []).length, 2);
    assert.match(html, /<span class="_headerIcon_[^"]* _headerIconCurrent_[^"]*" aria-hidden="true"><svg data-mark=""[^>]*><\/svg><\/span><span class="_groupLabel_[^"]*">Components<\/span>/);
    assert.match(html, /<span class="_headerIcon_[^"]* _headerIconCurrent_[^"]*" aria-hidden="true"><svg data-mark=""[^>]*><\/svg><\/span><span class="_subgroupLabel_[^"]*">Forms<\/span>/);
    assert.doesNotMatch(html, /<a[^>]*>[^<]*<svg/);
  });

  test("the count follows the subgroup label, muted", () => {
    const html = render(h(DocsNav, { groups: ICON_GROUPS }));
    assert.match(html, /<span class="_subgroupLabel_[^"]*">Forms<\/span><span class="_count_[^"]*">2<\/span>/);
    const css = readFileSync(new URL("../ui/DocsNav/DocsNav.module.css", import.meta.url), "utf8");
    assert.match(css, /\.count \{[^}]*color: var\(--text-muted\)/);
    assert.match(css, /\.headerIcon \{[^}]*width: var\(--icon-size-sm\)[^}]*color: var\(--text-muted\)/);
    assert.match(css, /\.headerIconCurrent \{[^}]*color: var\(--text-primary\)/);
  });

  test("contract: icons and counts only on headers", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/docsnav.json", import.meta.url), "utf8"));
    assert.ok(contract.props.groups.itemShape.icon);
    assert.ok(contract.props.items.itemShape.icon);
    assert.ok(contract.props.items.itemShape.count);
    assert.ok(contract.doNot.includes("Decorative icons and muted counts only on group/subgroup headers; no icons or badges on leaf items"));
  });
});

describe("DocsNav contract", () => {
  const read = (path) => JSON.parse(readFileSync(new URL(`../contracts/${path}`, import.meta.url), "utf8"));

  test("docsnav is in the index; appnav is gone", () => {
    const index = read("index.json");
    const row = index.find((item) => item.id === "docsnav");
    assert.equal(row?.path, "contracts/docsnav.json");
    assert.equal(index.some((item) => item.id === "appnav"), false);
  });

  test("lists --docsnav-* variables, a Motion a11y line and the AppNav deprecation", () => {
    const contract = read("docsnav.json");
    assert.ok(Object.keys(contract.cssVars).every((name) => name.startsWith("--docsnav-")));
    assert.ok(contract.a11y.requirements.some((line) => line.startsWith("Motion:")));
    assert.ok(contract.doNot.some((line) => /AppNav[^.]*deprecated alias of DocsNav/.test(line)));
    assert.ok(contract.props.footerLinks);
  });

  test("other contracts name DocsNav, never AppNav", () => {
    const dir = new URL("../contracts/", import.meta.url);
    for (const name of readdirSync(dir).filter((file) => file.endsWith(".json") && file !== "docsnav.json")) {
      const raw = readFileSync(new URL(name, dir), "utf8");
      const text = name === "index.json" ? raw.replace(/"intent": "Docs and catalog sidebar only[^"]*"/, "") : raw;
      assert.doesNotMatch(text, /AppNav/, name);
    }
  });
});
