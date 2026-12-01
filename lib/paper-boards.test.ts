import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PAPER_SPECIMENS, boardsFor, contractProps, enumValues } from "./paper-boards";

describe("paper boards", () => {
  test("every spec names real contract props", () => {
    for (const spec of PAPER_SPECIMENS) {
      const props = contractProps(spec.id);
      assert.ok(Object.keys(props).length > 0, `${spec.id} has a contract`);
      for (const axis of spec.axes) assert.ok(enumValues(spec.id, axis).length > 0, `${spec.id}.${axis} is an enum`);
      if (spec.sizes) assert.ok(enumValues(spec.id, "size").length > 0, `${spec.id}.size is an enum`);
      for (const state of spec.states) {
        for (const prop of Object.keys(state.props ?? {})) assert.ok(prop in props, `${spec.id}.${prop} is in the contract`);
      }
    }
  });

  test("board names follow the contract and never repeat", () => {
    const names = PAPER_SPECIMENS.flatMap((spec) => boardsFor(spec).map((board) => board.name));
    assert.equal(new Set(names).size, names.length);
    const button = boardsFor(PAPER_SPECIMENS.find((spec) => spec.id === "button")!).map((board) => board.name);
    assert.ok(button.includes("Button · Solid · Primary · Disabled"));
    assert.ok(button.includes("Button · Ghost · Danger · Dark"));
    assert.ok(button.includes("Button · Sizes"));
    // 4 appearances × 3 modes × 5 states, 12 dark boards, 1 sizes board.
    assert.equal(button.length, 60 + 12 + 1);
  });
});
