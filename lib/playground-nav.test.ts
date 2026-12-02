import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { SITE_NAV_GROUP_LABELS, buildSiteNavGroups, componentNavLinks } from "./playground-nav";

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

  test("Components is one flat list: Overview, then every component A–Z", () => {
    const items = group("Components").items;
    assert.ok(items.every((item) => !item.items), "no category subgroups");
    assert.equal(items[0].label, "Overview");
    assert.equal(items[0].href, "/components");
    assert.ok(isAtoZ(labels("Components").slice(1)));
    assert.equal(items.length - 1, componentNavLinks().length);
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

  test("prev / next on component pages follow the nav's A–Z order", () => {
    assert.ok(isAtoZ(componentNavLinks().map((link) => link.label)));
  });

  test("the current page is marked active", () => {
    const combobox = group("Components").items.find((item) => item.href === "/components/combobox");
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
});
