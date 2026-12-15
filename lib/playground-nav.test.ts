import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { ALL_BLOCK_DOCS, BLOCK_GROUPS, blockDoc } from "./blocks";
import {
  COMPONENT_GROUPS,
  COMPONENT_GROUP_ICONS,
  NAV_OPEN_INIT_SCRIPT,
  NAV_OPEN_STORAGE_KEY,
  NAV_OPEN_STYLE_ID,
  SITE_NAV_GROUP_LABELS,
  buildSiteNavGroups,
  componentCodeName,
  componentLabel,
  componentNavLinks,
  filterPlaygroundNavGroups,
} from "./playground-nav";
import { filterGalleryItems } from "./component-gallery";
import { guidanceSegments } from "./guidance-links";

const groups = buildSiteNavGroups("/components/combobox");
const group = (label: string) => {
  const found = groups.find((item) => item.label === label);
  assert.ok(found, `${label} group exists`);
  return found;
};
const labels = (label: string) => group(label).items.map((item) => item.label);
const isAtoZ = (list: string[]) =>
  list.every((label, index) => index === 0 || list[index - 1].localeCompare(label, "en", { sensitivity: "base" }) <= 0);

describe("docs site nav", () => {
  test("has the seven groups, in order, and every one starts open", () => {
    assert.deepEqual(
      groups.map((item) => item.label),
      [...SITE_NAV_GROUP_LABELS],
    );
  });

  test("no group asks to be the only open one", () => {
    // The shell passes openGroups, so several groups stay open at once; defaultOpen would only
    // matter to the accordion.
    assert.ok(groups.every((item) => item.defaultOpen === undefined));
  });

  test("Components: Overview, then each subcategory in registry order, A–Z inside each", () => {
    const items = group("Components").items;
    assert.equal(items[0].label, "Overview");
    assert.equal(items[0].href, "/components");
    assert.equal(items[0].items, undefined);
    const subgroups = items.slice(1);
    assert.deepEqual(
      subgroups.map((item) => item.label),
      COMPONENT_GROUPS.map((entry) => entry.label),
    );
    subgroups.forEach((subgroup, index) => {
      const entry = COMPONENT_GROUPS[index];
      const children = subgroup.items ?? [];
      assert.equal(subgroup.count, entry.ids.length, `${subgroup.label} count comes from the registry`);
      assert.equal(children.length, entry.ids.length);
      assert.ok(isAtoZ(children.map((child) => child.label)), `${subgroup.label}: ${children.map((child) => child.label).join(", ")}`);
      assert.ok(children.every((child) => !("icon" in child) && !("count" in child)), "leaf links stay text-only");
    });
    assert.equal(subgroups.reduce((sum, item) => sum + (item.items?.length ?? 0), 0), componentNavLinks().length);
  });

  test("every group and component subcategory has an icon; leaves have none", () => {
    for (const navGroup of groups) {
      assert.ok(navGroup.icon, `${navGroup.label} has an icon`);
      for (const item of navGroup.items) {
        if (item.items) assert.ok(item.icon, `${item.label} has an icon`);
        else assert.equal(item.icon, undefined, `${item.label} leaf has no icon`);
      }
    }
    assert.deepEqual(Object.keys(COMPONENT_GROUP_ICONS), COMPONENT_GROUPS.map((entry) => entry.label));
  });

  for (const label of ["Blocks", "Screens", "Patterns"]) {
    test(`${label}: Overview first, then A–Z`, () => {
      const list = labels(label);
      assert.equal(list[0], "Overview");
      assert.ok(list.length > 2);
      assert.ok(isAtoZ(list.slice(1)), list.join(", "));
    });
  }

  test("Docs and Design system keep their reading order", () => {
    assert.deepEqual(labels("Docs").slice(0, 3), ["Home", "Start here", "Get started"]);
    assert.deepEqual(labels("Design system").slice(0, 3), ["Color", "Typography", "Spacing"]);
    assert.equal(labels("Design system").at(-1), "Studio");
  });

  test("/studio marks Studio under Design system, not Patterns Overview", () => {
    const studio = buildSiteNavGroups("/studio");
    const find = (label: string) => studio.find((item) => item.label === label)!.items;
    assert.equal(find("Design system").find((item) => item.href === "/studio")?.active, true);
    assert.equal(find("Patterns")[0].active, false);
  });

  test("Home is active only on /", () => {
    const home = buildSiteNavGroups("/").find((item) => item.label === "Docs")!.items[0];
    assert.equal(home.href, "/");
    assert.equal(home.active, true);
    assert.equal(group("Docs").items[0].active, false);
  });

  test("prev / next on component pages follow the nav: group order, then A–Z inside each group", () => {
    const expected = COMPONENT_GROUPS.flatMap((entry) =>
      entry.ids.map((id) => componentLabel(id)).sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })),
    );
    assert.deepEqual(
      componentNavLinks().map((link) => link.label),
      expected,
    );
  });

  test("the current page is marked active", () => {
    const combobox = group("Components")
      .items.flatMap((item) => item.items ?? [item])
      .find((item) => item.href === "/components/combobox");
    assert.equal(combobox?.active, true);
  });

  test("the sidebar search is the kit Input, with its icon and ⌘K hint", () => {
    const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    const shell = read("app/_components/PlaygroundShell.tsx");
    assert.match(shell, /import \{[^}]*\bInput\b[^}]*\} from "agentic-ds-kit"/);
    const search = shell.slice(shell.indexOf('role="search"'), shell.indexOf("</div>", shell.indexOf('role="search"')));
    assert.match(search, /<Input\b/);
    assert.match(search, /type="search"/);
    assert.match(search, /iconStart="Search"/);
    assert.match(search, /end="⌘K"/);
    assert.doesNotMatch(shell, /<input\b/, "no raw <input> in the shell");
    // The shell's own CSS must not restyle the kit field's input.
    assert.doesNotMatch(read("app/_components/PlaygroundShell.module.css"), /(^|[\s,>])input\b/m);
  });

  test("stored closed groups are collapsed before first paint, with ids DocsNav uses", () => {
    const appended: { id: string; textContent: string }[] = [];
    const storage = new Map([[NAV_OPEN_STORAGE_KEY, JSON.stringify(["Docs", "Screens"])]]);
    const fakeDocument = {
      createElement: () => ({ id: "", textContent: "" }),
      head: { appendChild: (node: { id: string; textContent: string }) => appended.push(node) },
    };
    new Function("sessionStorage", "document", NAV_OPEN_INIT_SCRIPT)({ getItem: (key: string) => storage.get(key) ?? null }, fakeDocument);
    assert.equal(appended.length, 1);
    assert.equal(appended[0].id, NAV_OPEN_STYLE_ID);
    assert.match(appended[0].textContent, /#nav-group-design-system\{grid-template-rows:0fr!important\}/);
    assert.doesNotMatch(appended[0].textContent, /nav-group-docs\b|nav-group-screens\b/);
    // DocsNav names each group panel this way; the script must match it.
    const docsNav = readFileSync(new URL("../packages/kit/ui/DocsNav/DocsNav.tsx", import.meta.url), "utf8");
    assert.ok(docsNav.includes("`nav-group-${group.label.replace(/\\s+/g, \"-\").toLowerCase()}`"));
  });

  test("nothing stored: no style is added", () => {
    const appended: unknown[] = [];
    new Function("sessionStorage", "document", NAV_OPEN_INIT_SCRIPT)({ getItem: () => null }, { head: { appendChild: (n: unknown) => appended.push(n) } });
    assert.equal(appended.length, 0);
  });
});

describe("/blocks overview groups", () => {
  test("every block sits in exactly one job group, and every group slug is a block", () => {
    const listed = BLOCK_GROUPS.flatMap((entry) => entry.slugs);
    assert.equal(new Set(listed).size, listed.length, "a block is in two groups");
    for (const slug of listed) assert.ok(blockDoc(slug), `${slug} is not a block`);
    assert.deepEqual([...listed].sort(), ALL_BLOCK_DOCS.map((doc) => doc.slug).sort());
  });

  test("groups run Watch, Decide, Debug, Ship, Business, Productivity, Marketing", () => {
    assert.deepEqual(
      BLOCK_GROUPS.map((entry) => entry.label),
      ["Watch", "Decide", "Debug", "Ship", "Business", "Productivity", "Marketing"],
    );
  });
});

describe("spaced display labels", () => {
  test("PascalCase code names split into words", () => {
    assert.equal(componentLabel("treeview"), "Tree View");
    assert.equal(componentLabel("datetimepicker"), "Date Time Picker");
    assert.equal(componentLabel("agentcheckpoints"), "Agent Checkpoints");
    assert.equal(componentLabel("barlist"), "Bar List");
  });

  test("named cases", () => {
    assert.equal(componentLabel("inputotp"), "Input OTP");
    assert.equal(componentLabel("sidenav"), "Side Nav");
    assert.equal(componentLabel("docsnav"), "Docs Nav");
    assert.equal(componentLabel("anchornav"), "Anchor Nav");
    assert.equal(componentLabel("fieldset"), "Field Set");
  });

  test("one-word names stay one word", () => {
    for (const [id, label] of [["scorecard", "Scorecard"], ["scoreboard", "Scoreboard"], ["combobox", "Combobox"], ["heatmap", "Heatmap"], ["button", "Button"]]) {
      assert.equal(componentLabel(id), label);
    }
  });

  test("charts read as full names", () => {
    assert.deepEqual(
      ["barchart", "combochart", "scatterchart", "linechart", "piechart"].map(componentLabel),
      ["Bar Chart", "Combo Chart", "Scatter Chart", "Line Chart", "Pie Chart"],
    );
  });

  test("code names stay PascalCase", () => {
    assert.equal(componentCodeName("treeview"), "TreeView");
    assert.equal(componentCodeName("inputotp"), "InputOTP");
    assert.equal(componentCodeName("combochart"), "ComboChart");
  });

  test("sidebar search finds both spellings", () => {
    for (const query of ["treeview", "tree view"]) {
      const hits = filterPlaygroundNavGroups(groups, query).flatMap((entry) =>
        entry.items.flatMap((item) => (item.items ?? [item]).map((leaf) => leaf.label)),
      );
      assert.ok(hits.includes("Tree View"), `"${query}" finds Tree View`);
    }
  });

  test("gallery search finds both spellings", () => {
    for (const query of ["treeview", "tree view", "TreeView"]) {
      assert.ok(filterGalleryItems("all", query).some((item) => item.id === "treeview"), `"${query}" finds treeview`);
    }
  });

  test("guidance links still match code names in contract text", () => {
    const segments = guidanceSegments("For nested rows, use TreeView or ComboChart.");
    assert.deepEqual(
      segments.filter((segment) => segment.href).map((segment) => [segment.text, segment.href]),
      [["TreeView", "/components/treeview"], ["ComboChart", "/components/combochart"]],
    );
  });
});
