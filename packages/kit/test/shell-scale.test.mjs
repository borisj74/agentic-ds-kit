/**
 * Shell, surface and scale guards for patterns and screens (source checks, no build needed):
 * no hand-rolled rail, no page-wrapping Card inside the inset card, and nothing in the page CSS that
 * forces horizontal overflow. A browser check at 390, 768, 1280, 1440 and 1920 covers the rest.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const list = (dir, ext) =>
  readdirSync(new URL(dir, root), { recursive: true })
    .filter((name) => name.endsWith(ext))
    .map((name) => `${dir}${name}`);

const patternFiles = list("patterns/", ".tsx");
const screenDirs = readdirSync(new URL("ui/", root)).filter((name) => name.endsWith("Screen"));
const screenFiles = screenDirs.flatMap((dir) => list(`ui/${dir}/`, ".tsx"));
const pageCss = [
  ...list("patterns/", ".css"),
  ...screenDirs.flatMap((dir) => list(`ui/${dir}/`, ".css")),
  "lib/layout.css",
];

/** The `fr` tracks of a grid-template-columns value that sit outside any minmax(). */
function bareFr(value) {
  const stack = [];
  const found = [];
  const re = /([a-z-]+)?\(|\)|(-?\d*\.?\d+fr)\b/g;
  let match;
  while ((match = re.exec(value))) {
    if (match[0].endsWith("(")) stack.push(match[1] ?? "");
    else if (match[0] === ")") stack.pop();
    else if (!stack.includes("minmax")) found.push(match[2]);
  }
  return found;
}

describe("no hand-rolled rail", () => {
  test("the screens' shared app nav is a single kit SideNav that starts closed, with a labelled Toggle", () => {
    const nav = read("ui/shared/appNav.tsx");
    assert.match(nav, /<SideNavRoot[\s\S]*?variant="single"/);
    assert.doesNotMatch(nav, /variant="rail-subnav"/);
    assert.match(nav, /useStoredCollapsed\(true\)/);
    assert.match(nav, /<SideNavToggle[\s\S]*?aria-expanded=\{open\}/);
    assert.match(nav, /COLLAPSE_LABEL = "Collapse sidebar"/);
    assert.match(nav, /"agentic-ds-kit:app-shell:collapsed"/);
  });

  test("AppShellPattern's nav header Toggle is named and carries aria-expanded", () => {
    const shell = read("patterns/AppShellPattern/AppShellPattern.tsx");
    assert.match(shell, /<NavHeaderToggle \/>/);
    assert.match(shell, /<SideNavToggle closeLabel="Collapse sidebar" openLabel="Expand sidebar" aria-expanded=\{open\} \/>/);
  });

  test("the playground's Northwind shell is inset (the AppShellPattern default), single and closed by default", () => {
    const shell = readFileSync(new URL("../../../app/_components/northwindShell.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(shell, /layout: "flat"/);
    assert.match(shell, /defaultCollapsed: true/);
    assert.match(shell, /variant: "single"/);
    assert.doesNotMatch(shell, /variant: "rail-subnav"/);
  });

  test("the only nav elements in patterns and screens are the narrow Back bars", () => {
    const allowed = new Set([
      "patterns/RunDetailPattern/RunDetailPattern.tsx",
      "patterns/ListDetailPattern/ListDetailPattern.tsx",
      "ui/NotificationsInboxScreen/NotificationsInboxScreen.tsx",
    ]);
    for (const file of [...patternFiles, ...screenFiles]) {
      const source = read(file);
      assert.doesNotMatch(source, /role="navigation"/, file);
      if (!allowed.has(file)) assert.doesNotMatch(source, /<nav\b/, `${file}: use kit SideNav or AppHeader`);
    }
  });
});

describe("inset spacing (as the SideNav preview)", () => {
  test("layout-shell--inset puts the rail and page space-inset-md in from every edge and apart", () => {
    const layout = read("lib/layout.css");
    assert.match(layout, /\.layout-shell--inset \{[^}]*padding: var\(--space-inset-md\);/);
    assert.match(layout, /\.layout-shell--inset > \.layout-app \{\s*gap: var\(--space-inset-md\);/);
    assert.doesNotMatch(layout, /\.layout-shell--inset > \.layout-app > :only-child/);
  });

  test("an inset rail keeps SideNav's own surface (surface-card), not a transparent one", () => {
    assert.doesNotMatch(read("lib/layout.css"), /--sidenav-background:\s*transparent/);
  });

  test("the AppShell workspace switcher's mark starts on the row icons' axis, from tokens only", () => {
    assert.match(
      read("patterns/AppShellPattern/AppShellPattern.css"),
      /\.app-shell-pattern__workspace \{[^}]*margin-inline-start: calc\(var\(--sidenav-item-padding, var\(--space-inset-sm\)\) - var\(--space-3\) - var\(--border-control\)\);/,
    );
  });

  test("rails on an inset shell are radius md panels; the onboarding steps column is lg, like its panel", () => {
    assert.match(read("ui/shared/appNav.tsx"), /<SideNavRoot[\s\S]*?radius="md"/);
    assert.match(read("patterns/AppShellPattern/AppShellPattern.tsx"), /radius=\{inDrawer \|\| framed \? "md" : "none"\}/);
    assert.match(read("patterns/AppShellPattern/AppShellPattern.tsx"), /framed=\{layout === "inset"\}/);
    assert.match(read("patterns/SettingsPattern/SettingsPattern.tsx"), /<SideNavRoot aria-label="Settings" radius="md" open>/);
    assert.match(read("patterns/OnboardingPattern/OnboardingPattern.tsx"), /setup`\} radius="lg" open>/);
  });
});

describe("bare brand logo (SideNav.Brand markSurface)", () => {
  test("SideNav.Brand defaults to the brand tile and adds the bare surface only for none", () => {
    const blocks = read("ui/SideNav/SideNavBlocks.tsx");
    assert.match(blocks, /markSurface = "brand",/);
    assert.match(blocks, /markSurface === "none" && styles\.markSurfaceNone/);
    assert.match(read("ui/SideNav/SideNav.module.css"), /\.markSurfaceNone \{\s*background: transparent;\s*color: var\(--icon-brand\);/);
    assert.match(read("ui/SideNav/SideNav.tsx"), /markSurface=\{markSurface\}/);
    const prop = JSON.parse(read("contracts/sidenav.json")).props.markSurface;
    assert.deepEqual(prop.values, ["brand", "none"]);
    assert.equal(prop.default, "brand");
  });

  test("the screens' nav shows the bare Northwind logo, not the onBrand tile", () => {
    const nav = read("ui/shared/appNav.tsx");
    assert.match(nav, /markIcon=\{workspace\.icon \?\? <NorthwindLogo \/>\}\s*markSurface="none"/);
    assert.doesNotMatch(nav, /<NorthwindLogo onBrand/);
  });

  test("AppShellPattern's closed rail shows the bare workspace logo as the reopen mark", () => {
    const shell = read("patterns/AppShellPattern/AppShellPattern.tsx");
    assert.match(shell, /open \? \(\s*<WorkspaceSwitcher workspace=\{workspace\} \/>\s*\) : \(\s*<RailWorkspaceMark/);
    assert.match(shell, /markSurface=\{workspace\.mark \? "none" : nav\.markSurface\}/);
    assert.match(shell, /aria-controls=\{shell\?\.railId\}/);
    assert.match(shell, /markSurface=\{nav\.markSurface\}/);
  });
});

describe("no nested surface", () => {
  test("a single-column pattern page is one centred layout-container-md column, no padding of its own", () => {
    for (const [tsx, css, prefix] of [
      ["patterns/AgentActivityPattern/AgentActivityPattern.tsx", "patterns/AgentActivityPattern/AgentActivityPattern.css", "agent-activity"],
      ["patterns/AgentPermissionsPattern/AgentPermissionsPattern.tsx", "patterns/AgentPermissionsPattern/AgentPermissionsPattern.css", "agent-permissions"],
    ]) {
      assert.match(read(tsx), new RegExp(`<main className="layout-content">\\s*\\{/\\*[^*]*\\*/\\}\\s*<div className="layout-container-md ${prefix}-pattern__column">`));
      assert.doesNotMatch(read(css), new RegExp(`\\.${prefix}-pattern__content`));
    }
  });

  test("pages inside an inset card have no Card around the whole form", () => {
    assert.doesNotMatch(read("ui/SettingsPreferencesScreen/SettingsPreferencesScreen.tsx"), /<form[^>]*>\s*(\{\/\*[^*]*\*\/\}\s*)?<Card/);
    assert.doesNotMatch(read("patterns/SettingsPattern/GeneralSettings.tsx"), /<Card/);
  });

  test("no page or content container in pattern or screen CSS draws its own rounded frame", () => {
    for (const file of pageCss.filter((name) => name !== "lib/layout.css")) {
      const css = read(file);
      for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!/__(content|main|page|canvas)\b|\.(content|page|canvas)\b/.test(selector)) continue;
        assert.doesNotMatch(body, /border-radius/, `${file}: ${selector.trim()}`);
      }
    }
  });
});

describe("no horizontal overflow", () => {
  test("every fr track in page CSS is inside minmax(), so long content cannot push a column wider", () => {
    for (const file of pageCss) {
      for (const [, value] of read(file).matchAll(/grid-template-columns:\s*([^;]+);/g)) {
        assert.deepEqual(bareFr(value), [], `${file}: grid-template-columns: ${value}`);
      }
    }
  });

  test("nothing in page CSS sizes to the viewport width", () => {
    for (const file of pageCss) assert.doesNotMatch(read(file), /\b100vw\b/, file);
  });

  test("layout-split primary and secondary use minmax(0, …)", () => {
    const layout = read("lib/layout.css");
    assert.match(layout, /\.layout-split--primary \{[^}]*grid-template-columns: minmax\(0, 2fr\) minmax\(0, 1fr\);/);
    assert.match(layout, /\.layout-split--secondary \{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 2fr\);/);
  });
});
