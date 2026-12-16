import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";

/**
 * Component doc previews have no Controls panel: the component sits centered in the framed
 * canvas, and Variants plus the code snippets show the other props. Demo actions (Reset,
 * Increase) are ghost Buttons under the component (DemoActions).
 */
const root = resolve(import.meta.dirname, "..");
const componentsDir = join(root, "app", "components");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const docCss = strip(readFileSync(join(componentsDir, "ComponentDoc.module.css"), "utf8"));

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`(?:^|\\n|\\})\\s*${escaped}\\s*\\{([^{}]*)\\}`));
  assert.ok(match, `no ${selector} rule`);
  return match[1];
}

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(tsx?|css)$/.test(entry.name) ? [path] : [];
  });
}

describe("component doc preview", () => {
  test("the Controls panel and its host are gone", () => {
    assert.equal(existsSync(join(componentsDir, "ControlsPanel.tsx")), false);
    for (const file of sources(join(root, "app"))) {
      const text = readFileSync(file, "utf8");
      assert.doesNotMatch(text, /ControlsPanel|ControlsHost|aria-label="Controls"/, file);
    }
  });

  test("no panel or controls-toggle styles are left", () => {
    assert.doesNotMatch(
      docCss,
      /\.(panel|panelGroup|panelLabel|sizeGroup|sizeTab|radioList|radio|controlsHost|controlsToggle|controlsDrawer)\b/,
    );
  });

  test("the preview canvas centers the component in one column", () => {
    assert.match(rule(docCss, ".layout"), /grid-template-columns:\s*minmax\(0, 1fr\);/);
    assert.match(rule(docCss, ".canvas"), /place-items:\s*center;/);
  });

  test("the preview keeps the --space-6 inset", () => {
    assert.match(rule(docCss, ".layout"), /padding:\s*var\(--space-6\);/);
  });
});
