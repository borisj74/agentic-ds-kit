/**
 * Card and the card frames rest on the semantic --shadow-xs role, never a raw value. A framed
 * piece inside a Card inherits --kit-frame-shadow: none, so shadows never stack. Overlays keep
 * their own elevation. Reads the CSS sources; no build needed.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../ui/${path}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The declarations of the first top-level rule whose selector is exactly `selector`. */
function rule(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`(?:^|\\n|\\})\\s*${escaped}\\s*\\{([^{}]*)\\}`));
  assert.ok(match, `no ${selector} rule`);
  return match[1];
}

const RESTING = "box-shadow: var(--kit-frame-shadow, var(--shadow-xs));";

const FRAMES = [
  ["Card/Card.module.css", ".card"],
  ["Scorecard/Scorecard.module.css", ".card"],
  ["InsightCard/InsightCard.module.css", ".card"],
  ["DataTable/DataTable.module.css", ".root"],
  ["DataGrid/DataGrid.module.css", ".root"],
  ["shared/ChartFrame.module.css", ".frame"],
];

describe("card resting shadow", () => {
  for (const [file, selector] of FRAMES) {
    test(`${file} ${selector} uses the semantic shadow-xs role`, () => {
      const css = read(file);
      assert.ok(rule(css, selector).includes(RESTING), `${selector} should rest on --shadow-xs`);
      assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, "no raw colour values");
    });
  }

  test("framed pieces inside a Card drop their resting shadow", () => {
    assert.match(rule(read("Card/Card.module.css"), ".content"), /--kit-frame-shadow:\s*none;/);
  });

  test("a plain Scorecard has no frame and no shadow", () => {
    assert.match(rule(read("Scorecard/Scorecard.module.css"), ".plain"), /box-shadow:\s*none;/);
  });

  test("ModalCard keeps its overlay elevation", () => {
    const css = read("ModalCard/ModalCard.module.css");
    assert.match(rule(css, ".card"), /box-shadow:\s*var\(--shadow-lg\);/);
    assert.doesNotMatch(css, /kit-frame-shadow/);
  });

  test("the Card contract lists shadow.xs", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/card.json", import.meta.url), "utf8"));
    assert.ok(contract.tokens.includes("shadow.xs"));
  });
});
