import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

const kitRoot = fileURLToPath(new URL("..", import.meta.url));
const css = readFileSync(join(kitRoot, "lib/tokens.css"), "utf8");
const tokens = JSON.parse(readFileSync(join(kitRoot, "tokens/tokens.json"), "utf8"));
const usage = JSON.parse(readFileSync(join(kitRoot, "tokens/usage.json"), "utf8"));
const button = readFileSync(join(kitRoot, "ui/Button/Button.module.css"), "utf8");

const kebab = (str) => str.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();

/** The first :root block, before any media query. */
function rootBlock() {
  const start = css.indexOf(":root {");
  return css.slice(start, css.indexOf("\n}\n", start));
}

function reducedMotionBlock() {
  const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
  assert.notEqual(start, -1, "tokens.css has a prefers-reduced-motion block");
  return css.slice(start, css.indexOf("\n}\n", start));
}

describe("Motion tokens", () => {
  test("every role in tokens.json is emitted as a duration and easing pair", () => {
    const root = rootBlock();
    for (const role of Object.keys(tokens.semantic.motion.roles)) {
      assert.match(root, new RegExp(`--motion-${kebab(role)}-duration: `), `--motion-${kebab(role)}-duration`);
      assert.match(root, new RegExp(`--motion-${kebab(role)}-easing: `), `--motion-${kebab(role)}-easing`);
    }
  });

  test("primitive durations and easings come from tokens.json", () => {
    const root = rootBlock();
    for (const [step, value] of Object.entries(tokens.primitive.motionDuration)) {
      assert.ok(root.includes(`--motion-duration-${step}: ${value};`), `--motion-duration-${step}`);
    }
    for (const [name, value] of Object.entries(tokens.primitive.motionEase)) {
      assert.ok(root.includes(`--motion-ease-${kebab(name)}: ${value};`), `--motion-ease-${kebab(name)}`);
    }
  });

  test("--motion-press-scale is 0.97 and Button uses it, not a raw literal", () => {
    assert.ok(rootBlock().includes(`--motion-press-scale: ${tokens.semantic.motion.pressScale};`));
    assert.equal(tokens.semantic.motion.pressScale, "0.97");
    assert.match(button, /transform: scale\(var\(--motion-press-scale\)\)/);
    assert.doesNotMatch(button, /scale\(0\.\d+\)/);
  });

  test("reduced motion sets live, modal and expand durations to 0", () => {
    const block = reducedMotionBlock();
    for (const role of ["enter", "exit", "tick", "highlight", "modal", "modal-exit", "expand"]) {
      assert.ok(block.includes(`--motion-${role}-duration: var(--motion-duration-0);`), `${role} is 0 under reduced motion`);
    }
    assert.ok(block.includes("--motion-enter-blur: 0px;"));
  });

  test("interaction and overlay keep their timing under reduced motion (plain fades still read)", () => {
    const block = reducedMotionBlock();
    assert.ok(!block.includes("--motion-interaction-duration"));
    assert.ok(!block.includes("--motion-overlay-duration"));
  });

  test("--motion-fast and --motion-normal stay as deprecated aliases", () => {
    assert.match(rootBlock(), /--motion-fast: 150ms;/);
    assert.match(rootBlock(), /--motion-normal: 250ms;/);
    assert.match(rootBlock(), /Deprecated: use --motion-interaction-\*/);
    assert.match(usage.tokens["--motion-fast"].note, /Deprecated/);
    assert.match(usage.tokens["--motion-normal"].note, /Deprecated/);
  });
});
