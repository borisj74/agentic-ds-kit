/**
 * CLI `init`: a new Next app in a temp folder for every pattern (and a blank one), the pattern copied
 * in with its contract and `requires`, the right import in app/page.tsx, this kit's version in
 * package.json and the repo's next / react majors. Every generated app also typechecks, as `next build`
 * would do. No network: nothing is installed.
 * `init` reads patterns-src, which the kit build writes; `npm test` builds first.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const cli = fileURLToPath(new URL("../bin/agentic-ds-kit.mjs", import.meta.url));
const readJson = (url) => JSON.parse(readFileSync(url, "utf8"));
const { version } = readJson(new URL("../package.json", import.meta.url));
const repoRoot = readJson(new URL("../../../package.json", import.meta.url));
const manifest = readJson(new URL("../patterns-src/index.json", import.meta.url));
const patterns = manifest.filter((entry) => (entry.kind ?? "pattern") === "pattern");
const root = mkdtempSync(join(tmpdir(), "kit-init-"));
after(() => rmSync(root, { recursive: true, force: true }));

const run = (...args) => execFileSync(process.execPath, [cli, ...args], { encoding: "utf8", cwd: root });
const runFail = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", cwd: root });
const major = (range) => Number(/\d+/.exec(range)[0]);

const APP_FILES = [
  "package.json",
  "tsconfig.json",
  "next.config.ts",
  ".gitignore",
  ".mcp.json",
  ".cursor/mcp.json",
  ".cursor/rules/kit.mdc",
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "app/globals.css",
  "app/layout.tsx",
  "app/icons-on-demand.tsx",
  "app/page.tsx",
];

function assertApp(dir) {
  for (const file of APP_FILES) assert.ok(existsSync(join(dir, file)), `${file} is missing`);
  const layout = readFileSync(join(dir, "app/layout.tsx"), "utf8");
  assert.match(layout, /import "agentic-ds-kit\/tokens\.css";/);
  assert.match(layout, /import "agentic-ds-kit\/layout\.css";/);
  assert.match(layout, /<html lang="en" suppressHydrationWarning>/);
  // The reset loads before the kit's CSS; without it, padded full-width layout areas overflow sideways.
  assert.match(layout, /import "\.\/globals\.css";\nimport "agentic-ds-kit\/tokens\.css";/);
  const globals = readFileSync(join(dir, "app/globals.css"), "utf8");
  assert.match(globals, /\*,\s*\*::before,\s*\*::after\s*\{\s*box-sizing: border-box;\s*\}/);
  assert.match(globals, /body\s*\{\s*margin: 0;\s*\}/);
  const tsconfig = readJson(new URL(`file://${join(dir, "tsconfig.json")}`));
  assert.deepEqual(tsconfig.compilerOptions.paths["@/*"], ["./*"]);
  const mcp = readJson(new URL(`file://${join(dir, ".mcp.json")}`));
  // MCP runs the kit installed in the app, never an npx copy, so it matches the app's version.
  const bin = "node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs";
  assert.deepEqual(mcp.mcpServers["agentic-ds-kit"], { command: "node", args: [`\${CLAUDE_PROJECT_DIR:-.}/${bin}`, "mcp"] });
  // Cursor reads .cursor/mcp.json; the template folder is cursor/, so it must not land as cursor/.mcp.json.
  const cursorMcp = readJson(new URL(`file://${join(dir, ".cursor/mcp.json")}`));
  assert.deepEqual(cursorMcp.mcpServers["agentic-ds-kit"], { command: "node", args: [`\${workspaceFolder}/${bin}`, "mcp"] });
  assert.match(readFileSync(join(dir, "README.md"), "utf8"), /Run `npm install` before starting MCP/);
  // Only the kit rule: the repo's Jev token gate is not for apps.
  assert.deepEqual(readdirSync(join(dir, ".cursor/rules")), ["kit.mdc"]);
  const rule = readFileSync(join(dir, ".cursor/rules/kit.mdc"), "utf8");
  assert.match(rule, /^---\n[\s\S]*alwaysApply: true\n---\n/);
  assert.match(rule, /node_modules\/agentic-ds-kit\/contracts\/index\.compact\.json/);
  assert.doesNotMatch(rule, /packages\/kit|jev/i);
  assert.ok(!existsSync(join(dir, "cursor")), "cursor/ should be written as .cursor/");
  const kit = fileURLToPath(new URL("..", import.meta.url));
  // The app's AGENTS.md is the package's, minus the last line that says to copy it to the app root.
  const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
  const kitAgents = readFileSync(join(kit, "AGENTS.md"), "utf8");
  assert.match(kitAgents, /Copy this file to your app root/);
  assert.doesNotMatch(agents, /Copy this file to your app root/);
  assert.ok(agents.endsWith("\n") && !agents.endsWith("\n\n"), "AGENTS.md ends with one newline");
  assert.ok(kitAgents.startsWith(agents.trimEnd()), "AGENTS.md is otherwise the package's file");
  assert.equal(readFileSync(join(dir, "CLAUDE.md"), "utf8"), readFileSync(join(kit, "CLAUDE.md"), "utf8"));
}

/** Runs the layout's theme script on a fake <html>; returns the data-theme it ends with (null: unset). */
function themeAfterScript(layout, { theme = null, matchMedia }) {
  const script = /const THEME_SCRIPT = `([^`]+)`;/.exec(layout)?.[1];
  assert.ok(script, "app/layout.tsx has the theme script");
  let current = theme;
  const documentElement = {
    hasAttribute: (name) => name === "data-theme" && current !== null,
    setAttribute: (name, value) => {
      assert.equal(name, "data-theme");
      current = value;
    },
  };
  runInNewContext(script, { document: { documentElement }, window: { matchMedia } });
  return current;
}

describe("agentic-ds-kit init", () => {
  for (const pattern of patterns) {
    test(`--template ${pattern.id} writes an app that renders ${pattern.name}`, () => {
      const dir = join(root, `app-${pattern.id}`);
      const out = run("init", `app-${pattern.id}`, "--template", pattern.id);
      assert.match(out, /npm install/);
      assertApp(dir);

      const page = readFileSync(join(dir, "app/page.tsx"), "utf8");
      assert.match(page, new RegExp(`import \\{ (?:[\\w, ]+, )?${pattern.name} \\} from "@/components/patterns/${pattern.id}";`));
      assert.match(page, new RegExp(`<${pattern.name}[\\s/>]`));
      // One main landmark: the page's, or the pattern's own.
      const source = readFileSync(join(dir, "components/patterns", pattern.id, `${pattern.name}.tsx`), "utf8");
      // app-shell only mentions <main> in a comment: it is chrome, so the page brings the <main>.
      const ownMain = pattern.id !== "app-shell" && /<main[\s>]/.test(source);
      assert.equal(/<main[\s>]/.test(page), !ownMain, "page.tsx wraps the pattern in <main> unless the pattern has its own");

      const target = join(dir, "components/patterns", pattern.id);
      for (const file of pattern.files) assert.ok(existsSync(join(target, file)), `${pattern.id}/${file} is missing`);
      assert.ok(existsSync(join(target, `${pattern.id}.contract.json`)), "contract sits beside the pattern");
      for (const dep of pattern.requires ?? []) {
        const entry = manifest.find((p) => p.id === dep);
        for (const file of entry.files) {
          assert.ok(existsSync(join(dir, "components/patterns", dep, file)), `required ${dep}/${file} is missing`);
        }
      }
    });
  }

  test("--template settings renders the pattern as is: it brings its own settings nav and <main>", () => {
    const dir = join(root, "app-settings");
    const page = readFileSync(join(dir, "app/page.tsx"), "utf8");
    assert.match(page, /<SettingsPattern \/>/);
    assert.doesNotMatch(page, /AppShellPattern/);
    assert.ok(!existsSync(join(dir, "components/patterns/integration-settings")), "settings stands alone: integration-settings is not copied");
  });

  test("--template app-shell writes the shell with a nav around the page's <main>", () => {
    const page = readFileSync(join(root, "app-app-shell/app/page.tsx"), "utf8");
    assert.match(page, /<AppShellPattern\s+className="layout-shell--viewport"\s+nav=\{\{ title: "app-app-shell", items: \[/);
    assert.match(page, /<main className="layout-canvas">[\s\S]*<\/main>\s*<\/AppShellPattern>/);
  });

  test("--template insight-stack passes the required title and the pattern's demo findings", () => {
    const page = readFileSync(join(root, "app-insight-stack/app/page.tsx"), "utf8");
    assert.match(page, /import \{ DEMO_INSIGHTS, InsightStackPattern \} from "@\/components\/patterns\/insight-stack";/);
    assert.match(page, /<InsightStackPattern title="[^"]+" items=\{DEMO_INSIGHTS\} \/>/);
  });

  test("every template and the blank page typecheck with the app's own compiler options", () => {
    const dir = join(root, "typecheck");
    mkdirSync(dir);
    run("init", "typecheck/blank");
    const apps = ["blank"];
    for (const pattern of patterns) {
      run("init", `typecheck/${pattern.id}`, "--template", pattern.id);
      apps.push(pattern.id);
    }
    symlinkSync(fileURLToPath(new URL("../../../node_modules", import.meta.url)), join(dir, "node_modules"), "junction");
    // One program for all apps (much faster than one each): "@/*" tries every app, and each app's
    // copy of a pattern is the same file.
    const { compilerOptions } = readJson(new URL(`file://${join(dir, "blank/tsconfig.json")}`));
    assert.equal(compilerOptions.strict, true);
    const tsconfig = {
      compilerOptions: { ...compilerOptions, incremental: false, paths: { "@/*": apps.map((app) => `./${app}/*`) } },
      include: apps.flatMap((app) => [`${app}/**/*.ts`, `${app}/**/*.tsx`]),
    };
    writeFileSync(join(dir, "tsconfig.json"), JSON.stringify(tsconfig));
    const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
    const result = spawnSync(process.execPath, [tsc, "--noEmit", "-p", dir], { encoding: "utf8", cwd: dir });
    assert.equal(result.status, 0, `generated apps have type errors:\n${result.stdout}${result.stderr}`);
  });

  test("accepts the same name forms as add", () => {
    run("init", "named", "--template", "DashboardPattern");
    assert.match(readFileSync(join(root, "named/app/page.tsx"), "utf8"), /from "@\/components\/patterns\/dashboard"/);
  });

  test("without --template writes a blank page with a PageHeader in <main>", () => {
    run("init", "blank");
    const dir = join(root, "blank");
    assertApp(dir);
    const page = readFileSync(join(dir, "app/page.tsx"), "utf8");
    assert.match(page, /import \{ PageHeader \} from "agentic-ds-kit";/);
    assert.match(page, /<main className="layout-canvas">/);
    assert.ok(!existsSync(join(dir, "components")));
  });

  test("the layout follows the OS dark setting before paint, and an explicit data-theme wins", () => {
    run("init", "themed");
    const layout = readFileSync(join(root, "themed/app/layout.tsx"), "utf8");
    assert.match(layout, /<head>[\s\S]*__html: THEME_SCRIPT[\s\S]*<\/head>\s*<body>/, "the script runs before the body");
    assert.match(layout, /html\{color-scheme:light\}html\[data-theme="dark"\]\{color-scheme:dark\}/);

    const os = (dark) => (query) => ({ matches: dark && query === "(prefers-color-scheme: dark)" });
    assert.equal(themeAfterScript(layout, { matchMedia: os(true) }), "dark");
    assert.equal(themeAfterScript(layout, { matchMedia: os(false) }), null);
    for (const theme of ["light", "dark"]) {
      for (const dark of [true, false]) {
        assert.equal(themeAfterScript(layout, { theme, matchMedia: os(dark) }), theme, `data-theme="${theme}", OS dark: ${dark}`);
      }
    }
    assert.equal(themeAfterScript(layout, {}), null, "no matchMedia: stays light, no error");
  });

  test("package.json uses this kit's version and the repo's next / react majors", () => {
    run("init", "Version Check");
    const pkg = readJson(new URL(`file://${join(root, "Version Check", "package.json")}`));
    assert.equal(pkg.name, "version-check");
    assert.equal(pkg.private, true);
    assert.deepEqual(Object.keys(pkg.scripts).sort(), ["build", "dev", "start"]);
    assert.equal(pkg.dependencies["agentic-ds-kit"], `^${version}`);
    for (const name of ["next", "react", "react-dom"]) {
      assert.equal(major(pkg.dependencies[name]), major(repoRoot.dependencies[name]), `${name} major`);
    }
    for (const name of ["typescript", "@types/node", "@types/react", "@types/react-dom"]) {
      assert.ok(pkg.devDependencies[name], `${name} in devDependencies`);
    }
  });

  test("refuses a folder that is not empty, unless --force (then it only adds missing files)", () => {
    const dir = join(root, "busy");
    mkdirSync(dir);
    writeFileSync(join(dir, "README.md"), "mine\n");
    const result = runFail("init", "busy", "--template", "dashboard");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /already exists and is not empty/);
    assert.ok(!existsSync(join(dir, "package.json")), "nothing written");

    const out = run("init", "busy", "--template", "dashboard", "--force");
    assert.match(out, /Skipped[^\n]*\n\s+README\.md/);
    assert.equal(readFileSync(join(dir, "README.md"), "utf8"), "mine\n");
    assert.ok(existsSync(join(dir, "package.json")));
    assert.ok(existsSync(join(dir, "components/patterns/dashboard/dashboard.contract.json")));
  });

  test("an unknown template fails and lists the patterns (not recipes)", () => {
    const result = runFail("init", "nope", "--template", "app-header");
    assert.equal(result.status, 1);
    for (const pattern of patterns) assert.match(result.stderr, new RegExp(`^  ${pattern.id}$`, "m"));
    assert.ok(!/^ {2}app-header$/m.test(result.stderr));
    assert.ok(!existsSync(join(root, "nope")));
  });

  test("needs a folder", () => {
    const result = runFail("init");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /name the folder/);
  });
});
