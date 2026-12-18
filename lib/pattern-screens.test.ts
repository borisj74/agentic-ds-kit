import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PATTERN_VIEWS, SETTINGS_SCREENS, SETTINGS_TABS, patternViewIds, type ScreenSlug } from "./pattern-screens";

describe("settings preview states", () => {
  test("the toolbar shows the five settings tabs, General first", () => {
    assert.deepEqual(
      PATTERN_VIEWS.settings.map((item) => item.id),
      [...SETTINGS_TABS],
    );
    assert.equal(PATTERN_VIEWS.settings[0].id, "general");
  });

  test("every settings tab is a settings screen with its label", () => {
    for (const view of PATTERN_VIEWS.settings) {
      const screen = SETTINGS_SCREENS.find((item) => item.id === view.id);
      assert.ok(screen, `${view.id} is not in SETTINGS_SCREENS`);
      assert.equal(view.label, screen.label);
    }
  });

  test("every settings screen still opens by link", () => {
    const ids = patternViewIds("settings");
    for (const screen of SETTINGS_SCREENS) assert.ok(ids.includes(screen.id), `${screen.id} no longer opens`);
  });

  test("other patterns open exactly their tabs", () => {
    for (const slug of Object.keys(PATTERN_VIEWS) as ScreenSlug[]) {
      if (slug === "settings") continue;
      assert.deepEqual(
        patternViewIds(slug),
        PATTERN_VIEWS[slug].map((item) => item.id),
      );
    }
  });
});
