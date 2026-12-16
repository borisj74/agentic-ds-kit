import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, test } from "node:test";

const ROOT = resolve(import.meta.dirname, "..");
const APP = join(ROOT, "app");

/**
 * Every docs route: app/**\/page.tsx, except the bare /frame/ screens shown inside iframes and the
 * landing page at /, which has its own top bar instead of the docs chrome (PlaygroundShell skips it).
 */
function docRoutes(dir = APP): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "frame" && dir === APP ? [] : docRoutes(path);
    return name === "page.tsx" && dir !== APP ? [path] : [];
  });
}

/** The local modules a file imports (relative or "@/"), resolved to .tsx / .ts files. */
function localImports(file: string): string[] {
  const source = readFileSync(file, "utf8");
  const specs = [...source.matchAll(/from\s+"((?:\.{1,2}|@)\/[^"]+)"/g)].map((match) => match[1]);
  return specs.flatMap((spec) => {
    const base = spec.startsWith("@/") ? join(ROOT, spec.slice(2)) : resolve(dirname(file), spec);
    const hit = [`${base}.tsx`, `${base}.ts`, join(base, "index.tsx"), join(base, "index.ts")].find((path) => existsSync(path));
    return hit ? [hit] : [];
  });
}

/** True when the route renders <DocPage> itself or through a component it imports. */
function rendersDocPage(file: string, depth = 3, seen = new Set<string>()): boolean {
  if (seen.has(file)) return false;
  seen.add(file);
  if (/<DocPage[\s>]/.test(readFileSync(file, "utf8"))) return true;
  if (depth === 0) return false;
  return localImports(file).some((next) => rendersDocPage(next, depth - 1, seen));
}

describe("docs page wrapper", () => {
  test("every docs route renders through the shared DocPage", () => {
    const routes = docRoutes();
    assert.ok(routes.length > 10, "found the docs routes");
    const missing = routes.filter((route) => !rendersDocPage(route)).map((route) => route.slice(ROOT.length + 1));
    assert.deepEqual(missing, []);
  });

  test("the old per-page wrappers are gone", () => {
    const css = readFileSync(join(APP, "playground.module.css"), "utf8");
    for (const name of ["page", "shell", "wideShell", "docPage", "docShell", "opsShell"]) {
      assert.doesNotMatch(css, new RegExp(`^\\.${name}\\s*\\{`, "m"), `.${name} is still defined`);
    }
  });
});
