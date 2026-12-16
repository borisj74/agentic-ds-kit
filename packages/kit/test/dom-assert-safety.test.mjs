/**
 * No test hands a DOM element to an assert that prints its values on failure.
 *
 * When assert.equal, strictEqual, deepEqual and friends fail, Node renders `actual` and `expected`
 * deep into the error message. A jsdom element that React rendered links to the whole fiber tree
 * and window, so one failing assert ran for minutes at 2 GB and more (it took the suite to 200+ GB).
 * Compare something small instead: `assert.ok(document.activeElement === el, msg)`, or
 * `assert.equal(el?.outerHTML ?? null, null, msg)` to show what was found.
 *
 * This is a source scan, so it only sees elements it can name: `document.activeElement`,
 * `document.body`, and a direct `querySelector(…)`, `closest(…)` or `getElementById(…)` call.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const testDir = dirname(fileURLToPath(import.meta.url));
const PRINTING = ["equal", "strictEqual", "deepEqual", "deepStrictEqual", "notEqual", "notStrictEqual", "notDeepEqual", "notDeepStrictEqual"];
const CALL = new RegExp(`\\bassert\\.(${PRINTING.join("|")})\\(`, "g");

/** Splits the call's arguments at top-level commas, starting right after its "(". Null if unbalanced. */
function callArguments(source, start) {
  const args = [];
  let depth = 0;
  let current = "";
  for (let index = start; index < source.length; index++) {
    const character = source[index];
    if (character === '"' || character === "'" || character === "`") {
      let end = index + 1;
      while (end < source.length && source[end] !== character) end += source[end] === "\\" ? 2 : 1;
      current += source.slice(index, end + 1);
      index = end;
      continue;
    }
    if ("([{".includes(character)) depth++;
    if (")]}".includes(character)) {
      if (depth === 0) {
        args.push(current.trim());
        return { args, end: index };
      }
      depth--;
    }
    if (character === "," && depth === 0) {
      args.push(current.trim());
      current = "";
      continue;
    }
    current += character;
  }
  return null;
}

/** True when the expression is plainly a DOM element (or null from a query). */
function namesAnElement(expression) {
  const text = expression.replace(/\s+/g, " ").trim();
  if (/^(document|window\.document)\.(activeElement|body)$/.test(text)) return true;
  const call = text.match(/\.(querySelector|closest|getElementById)\(/g);
  if (!call) return false;
  const last = text.lastIndexOf(call[call.length - 1]);
  const tail = callArguments(text, last + call[call.length - 1].length);
  return tail !== null && tail.end === text.length - 1;
}

export function unsafeAsserts(source) {
  const found = [];
  for (const match of source.matchAll(CALL)) {
    const call = callArguments(source, match.index + match[0].length);
    if (!call) continue;
    const [actual = "", expected = ""] = call.args;
    const safeNegation = match[1].startsWith("not") && (expected === "null" || expected === "undefined");
    if (!safeNegation && (namesAnElement(actual) || namesAnElement(expected))) {
      found.push({ line: source.slice(0, match.index).split("\n").length, text: source.slice(match.index, call.end + 1) });
    }
  }
  return found;
}

test("the scan flags elements and leaves strings, booleans and lists alone", () => {
  const flagged = (line) => unsafeAsserts(line).length > 0;
  assert.ok(flagged("assert.equal(document.activeElement, button);"));
  assert.ok(flagged('assert.equal(container.querySelector("[aria-live]"), null, "none");'));
  assert.ok(flagged('assert.strictEqual(row, node.closest("tr"));'));
  assert.ok(flagged("assert.notEqual(document.activeElement, items()[0]);"));
  assert.ok(!flagged('assert.equal(container.querySelector("button").textContent, "Save");'));
  assert.ok(!flagged('assert.equal(container.querySelector("[aria-live]")?.outerHTML ?? null, null);'));
  assert.ok(!flagged("assert.ok(document.activeElement === button);"));
  assert.ok(!flagged('assert.notEqual(container.querySelector("form"), null);'));
  assert.ok(!flagged('assert.deepEqual([...list.querySelectorAll("li")].map((li) => li.textContent), ["a"]);'));
});

test("no test passes a DOM element to an assert that prints it", () => {
  const files = readdirSync(testDir).filter((file) => file.endsWith(".mjs") && file !== "dom-assert-safety.test.mjs");
  const problems = files.flatMap((file) =>
    unsafeAsserts(readFileSync(join(testDir, file), "utf8")).map(({ line, text }) => `test/${file}:${line}  ${text.replace(/\s+/g, " ").slice(0, 120)}`),
  );
  assert.deepEqual(problems, [], "Compare with assert.ok(a === b) or el?.outerHTML instead; see the note at the top of this file.");
});
