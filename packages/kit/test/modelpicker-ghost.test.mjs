/**
 * ModelPicker appearance: "outline" (default) keeps the bordered field trigger with
 * name · cost · tagline; "ghost" is a borderless kit Button with the model name and a ChevronDown.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let h;
let renderToStaticMarkup;
let ModelPicker;

const MODELS = [{ id: "sonnet", name: "Sonnet 5.5", vendor: "Anthropic", costTier: "Standard", tagline: "balanced" }];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ModelPicker } = await import("../dist/ui/ModelPicker/ModelPicker.js"));
});

const render = (props) => renderToStaticMarkup(h(ModelPicker, { models: MODELS, value: "sonnet", hideLabel: true, ...props }));

describe("ModelPicker appearance", () => {
  test("default outline keeps the field trigger with cost and tagline", () => {
    const html = render({});
    assert.match(html, /Sonnet 5\.5 · Standard · balanced/);
    assert.match(html, /lucide-chevrons-up-down/, "the field trigger keeps its ChevronsUpDown");
    assert.doesNotMatch(html, /lucide-chevron-down /);
  });

  test("ghost is a Button with the name only and a ChevronDown", () => {
    const html = render({ appearance: "ghost", size: "sm" });
    assert.match(html, />Sonnet 5\.5</);
    assert.doesNotMatch(html, /Standard · balanced/);
    assert.doesNotMatch(html, /lucide-cpu/);
    assert.match(html, /lucide-chevron-down/);
    assert.match(html, /<label[^>]*for="([^"]+)"[\s\S]*<button[^>]*id="\1"/, "the label still names the trigger");
  });

  test("the contract lists appearance, default outline", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/modelpicker.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.props.appearance.values, ["outline", "ghost"]);
    assert.equal(contract.props.appearance.default, "outline");
  });
});
