/**
 * Screens never style a kit component's root through className. A screen that needs layout around
 * a kit piece (a flex basis, a min-width, a negative margin) puts it on a wrapper element the screen
 * owns, or uses the piece's own public props. This scans every packages/kit/ui/*Screen*\/*.tsx with
 * the TypeScript parser and fails with file:line on any JSX tag that is a kit component (imported
 * from ../<Name>) and carries className, slot props (eyebrow, actions, subtitle) included.
 * Plain HTML, Lucide icons and components defined in the same file are not kit roots and pass.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const kitRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const uiDir = path.join(kitRoot, "ui");

/**
 * Known exceptions, each with its reason. Keyed by file, tag and the className expression, not by
 * line, so an edit above it doesn't break the entry.
 */
const ALLOWED = [
  {
    // The agent name leads its row in full ink (--text-fg), not the ghost neutral muted text.
    // Button has no public prop for that, and a new shared prop was not approved, so this one
    // className stays (colour only; layout lives on the screen-owned .agentNameSlot wrapper).
    file: "AgentsListScreen/AgentsListScreen.tsx",
    tag: "Button",
    value: "styles.agentName",
  },
];

/**
 * Names a file imports from a sibling kit folder (../Button, ../Badge/Badge), plus the components
 * (capitalised names) it imports from ../shared (AppNav). Type-only imports don't count.
 */
function kitImports(sourceFile) {
  const names = new Set();
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const from = statement.moduleSpecifier.text;
    const shared = /^\.\.\/shared\//.test(from);
    if (!shared && !/^\.\.\/[A-Z]/.test(from)) continue;
    const clause = statement.importClause;
    if (!clause || clause.isTypeOnly) continue;
    const add = (name) => {
      if (!shared || /^[A-Z]/.test(name)) names.add(name);
    };
    if (clause.name) add(clause.name.text);
    if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const element of clause.namedBindings.elements) {
        if (!element.isTypeOnly) add(element.name.text);
      }
    }
  }
  return names;
}

/** The tag's name for matching: Tabs for <Tabs>, and for <Tabs.Panel> too (the leftmost identifier). */
function tagRoot(tagName) {
  let node = tagName;
  while (ts.isPropertyAccessExpression(node)) node = node.expression;
  return ts.isIdentifier(node) ? node.text : null;
}

/** Every className on a kit-component JSX tag in `source`: [{ line, tag, value }]. */
export function findKitClassNames(source, fileName = "screen.tsx") {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const kit = kitImports(sourceFile);
  const hits = [];
  const visit = (node) => {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      kit.has(tagRoot(node.tagName))
    ) {
      for (const attribute of node.attributes.properties) {
        if (!ts.isJsxAttribute(attribute) || attribute.name.getText(sourceFile) !== "className") continue;
        const init = attribute.initializer;
        const value = !init
          ? ""
          : ts.isJsxExpression(init) && init.expression
            ? init.expression.getText(sourceFile)
            : init.getText(sourceFile);
        hits.push({
          line: sourceFile.getLineAndCharacterOfPosition(attribute.getStart(sourceFile)).line + 1,
          tag: node.tagName.getText(sourceFile),
          value,
        });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return hits;
}

function screenFiles() {
  return readdirSync(uiDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.includes("Screen"))
    .flatMap((entry) =>
      readdirSync(path.join(uiDir, entry.name))
        .filter((file) => file.endsWith(".tsx"))
        .map((file) => `${entry.name}/${file}`),
    );
}

describe("screens style kit roots only through wrappers they own", () => {
  test("no kit-root className in any screen, outside the allowlist", () => {
    const files = screenFiles();
    assert.ok(files.length > 0, "found no screen files to scan");
    const problems = [];
    for (const file of files) {
      const source = readFileSync(path.join(uiDir, file), "utf8");
      for (const hit of findKitClassNames(source, file)) {
        const allowed = ALLOWED.some((entry) => entry.file === file && entry.tag === hit.tag && entry.value === hit.value);
        if (!allowed) problems.push(`packages/kit/ui/${file}:${hit.line} <${hit.tag} className={${hit.value}}>`);
      }
    }
    assert.deepEqual(
      problems,
      [],
      `Kit roots styled by className (wrap the kit piece in a screen-owned element instead):\n${problems.join("\n")}`,
    );
  });

  test("every allowlist entry still matches, so stale entries get removed", () => {
    for (const entry of ALLOWED) {
      const source = readFileSync(path.join(uiDir, entry.file), "utf8");
      const found = findKitClassNames(source, entry.file).some((hit) => hit.tag === entry.tag && hit.value === entry.value);
      assert.ok(found, `allowlist entry no longer matches: ${entry.file} <${entry.tag} className={${entry.value}}>`);
    }
  });

  test("flags a kit root on a multi-line tag", () => {
    const source = `import { Select } from "../Select";
export function S() {
  return (
    <Select
      size="sm"
      className={styles.owner}
    />
  );
}`;
    assert.deepEqual(findKitClassNames(source), [{ line: 6, tag: "Select", value: "styles.owner" }]);
  });

  test("flags a kit root inside a slot prop", () => {
    const source = `import { PageHeader } from "../PageHeader";
import { ShimmerText } from "../ShimmerText";
import { Button } from "../Button";
export function S() {
  return (
    <PageHeader
      title="Runs"
      subtitle={<ShimmerText className={styles.liveWord}>Running</ShimmerText>}
      actions={<><Button className={styles.keyHints}>Shortcuts</Button></>}
    />
  );
}`;
    assert.deepEqual(
      findKitClassNames(source).map((hit) => hit.tag),
      ["ShimmerText", "Button"],
    );
  });

  test("flags ../shared components and member tags", () => {
    const source = `import { AppNav } from "../shared/appNav";
import { cx } from "../shared/cx";
import { Tabs } from "../Tabs";
export function S() {
  return (
    <>
      <AppNav className={styles.nav} />
      <Tabs.Panel className={styles.panel} />
      <div className={cx(styles.a)} />
    </>
  );
}`;
    assert.deepEqual(
      findKitClassNames(source).map((hit) => hit.tag),
      ["AppNav", "Tabs.Panel"],
    );
  });

  test("passes plain HTML inside a slot prop (the eyebrow span)", () => {
    const source = `import { PageHeader } from "../PageHeader";
export function S() {
  return <PageHeader title="Eval" eyebrow={<span className={styles.eyebrowText}>Today</span>} />;
}`;
    assert.deepEqual(findKitClassNames(source), []);
  });

  test("passes Lucide icons, same-file components and type-only imports", () => {
    const source = `import { ChevronRight } from "lucide-react";
import type { Badge } from "../Badge";
import { Button } from "../Button";
function Local({ className }) { return <div className={className} />; }
export function S({ path }) {
  const Heading = path ? "h4" : "h3";
  return (
    <>
      <ChevronRight className={styles.arrow} size={16} />
      <Local className={styles.local} />
      <Heading className={styles.stepName}>Step</Heading>
      <Badge className={styles.type} />
      <span className={styles.slot}><Button>Open</Button></span>
    </>
  );
}`;
    assert.deepEqual(findKitClassNames(source), []);
  });

  test("the real eyebrow spans in EvalCompare and NotificationsInbox pass", () => {
    for (const file of ["EvalCompareScreen/EvalCompareScreen.tsx", "NotificationsInboxScreen/NotificationsInboxScreen.tsx"]) {
      const source = readFileSync(path.join(uiDir, file), "utf8");
      assert.match(source, /eyebrow=\{/, `${file} no longer has an eyebrow slot; update this check`);
      const inSpans = findKitClassNames(source, file).filter((hit) => /eyebrow/i.test(hit.value));
      assert.deepEqual(inSpans, [], `${file}: eyebrow className flagged`);
    }
  });
});
