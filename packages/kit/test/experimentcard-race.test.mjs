/**
 * ExperimentCard, direction B (Race): letter Avatars, lift against the control with kit Delta, a Meter bar per
 * variant sized against the best value, a confidence Meter with a 95% mark, and every action at the footer's end.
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

let React;
let renderToStaticMarkup;
let ExperimentCard;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ExperimentCard } = await import("../dist/ui/ExperimentCard/ExperimentCard.js"));
});

const noop = () => {};
const BASE = { name: "Checkout button copy", metricLabel: "Conversion rate", dates: "02–16 Nov" };
const RUNNING = [
  { id: "a", label: "Checkout v1", traffic: 50, value: "4.1%" },
  { id: "b", label: "Checkout v2", traffic: 50, value: "4.6%", isLeading: true },
];
const WON = [
  { id: "a", label: "Checkout v1", traffic: 50, value: "4.1%" },
  { id: "b", label: "Checkout v2", traffic: 50, value: "4.6%", isWinner: true },
];
const html = (props) => renderToStaticMarkup(React.createElement(ExperimentCard, { ...BASE, ...props }));
const text = (out) => out.replace(/<[^>]+>/g, "");
const meters = (out) => out.match(/<div[^>]*data-nistha="meter"[^>]*>/g) ?? out.match(/<div[^>]*role="progressbar"[^>]*>/g) ?? [];

describe("ExperimentCard race", () => {
  test("meta line in one family, no FlaskConical or Info", () => {
    const out = html({ status: "running", variants: RUNNING, confidenceNote: "84% sure", onStop: noop, onView: noop });
    assert.match(text(out), /Conversion rate · 02–16 Nov/);
    assert.doesNotMatch(out, /lucide-flask-conical|lucide-info/);
  });

  test("control reads 'control', others read their lift vs control", () => {
    const out = text(html({ status: "running", variants: RUNNING }));
    assert.match(out, /control · 50%/);
    assert.match(out, /\+12\.2% vs control · 50%/);
  });

  test("lift is neutral while running and success on the winner once concluded", () => {
    const running = html({ status: "running", variants: RUNNING });
    const concluded = html({ status: "concluded", variants: WON, onShip: noop });
    const deltaClass = (out) => out.match(/<span class="([^"]*_delta_[^"]*)"/)?.[1] ?? out.match(/<span[^>]*data-nistha="delta"[^>]*class="([^"]*)"/)?.[1] ?? "";
    assert.match(deltaClass(running), /neutral/);
    assert.match(deltaClass(concluded), /success/);
  });

  test("letter Avatars: A neutral, B info, C accent, hidden from screen readers", () => {
    const variants = [
      { id: "a", label: "One", traffic: 34 },
      { id: "b", label: "Two", traffic: 33 },
      { id: "c", label: "Three", traffic: 33 },
    ];
    const out = html({ status: "draft", variants });
    const avatars = out.match(/<span[^>]*aria-hidden="true"[^>]*role="img"[^>]*>|<span[^>]*role="img"[^>]*aria-hidden="true"[^>]*>/g) ?? [];
    assert.equal(avatars.length, 3);
    assert.match(avatars[0], /tintNeutral/);
    assert.match(avatars[1], /tintInfo/);
    assert.match(avatars[2], /tintHighlight/);
  });

  test("bars sized against the best value; the leader is brand, the rest neutral", () => {
    const out = html({ status: "running", variants: RUNNING });
    const bars = meters(out);
    assert.equal(bars.length, 2);
    assert.match(bars[0], /aria-valuenow="89"/);
    assert.match(bars[1], /aria-valuenow="100"/);
    assert.match(bars[0], /aria-hidden="true"/);
    const fills = out.match(/<span class="[^"]*_fill_[^"]*"/g) ?? [];
    assert.match(fills[0], /fillNeutral/);
    assert.match(fills[1], /brand/);
  });

  test("a value that does not start with a number: no bar, no lift, no crash", () => {
    const out = html({
      status: "running",
      variants: [
        { id: "a", label: "One", traffic: 50, value: "$4" },
        { id: "b", label: "Two", traffic: 50, value: "n/a" },
      ],
    });
    assert.equal(meters(out).length, 0);
    assert.doesNotMatch(text(out), /vs control/);
  });

  test("draft: no values, no bars", () => {
    const out = html({ status: "draft", variants: [{ id: "a", label: "One", traffic: 50 }, { id: "b", label: "Two", traffic: 50 }] });
    assert.equal(meters(out).length, 0);
    assert.match(text(out), /no data yet/);
  });

  test("confidence draws a Confidence progressbar with a 95% mark", () => {
    const out = html({ status: "running", variants: RUNNING, confidence: 0.84, confidenceNote: "84% sure B is better · needs 95%, about 4 days" });
    assert.match(out, /aria-label="Confidence"[^>]*aria-valuenow="84"|aria-valuenow="84"[^>]*aria-label="Confidence"/);
    assert.match(out, /_target_[^"]*" style="left:95%"/);
    assert.doesNotMatch(html({ status: "running", variants: RUNNING, confidenceNote: "note only" }), /aria-label="Confidence"/);
  });

  test("footer: every action at the end; running Stop ghost then View outline", () => {
    const out = html({ status: "running", variants: RUNNING, onStop: noop, onView: noop });
    const footer = out.slice(out.indexOf("footerActions"));
    assert.ok(footer.indexOf(">Stop<") < footer.indexOf(">View<"), "Stop then View, both inside the end group");
    assert.match(out, /<button[^>]*class="[^"]*ghost[^"]*"[^>]*>(?:(?!<\/button>).)*Stop/);
    assert.match(out, /<button[^>]*class="[^"]*outline[^"]*"[^>]*>(?:(?!<\/button>).)*View/);
  });

  test("concluded with a winner: View ghost then Ship winner; winner row on primary-subtle", () => {
    const out = html({ status: "concluded", variants: WON, onShip: noop, onView: noop });
    const footer = out.slice(out.indexOf("footerActions"));
    assert.ok(footer.indexOf(">View<") < footer.indexOf("Ship winner"));
    assert.match(out, /_variantWinner_/);
  });

  test("every state still renders: loading, error with Try again, inconclusive, stopped", () => {
    assert.match(html({ status: "running", variants: [], loading: true }), /aria-busy="true"/);
    const failed = html({ status: "running", variants: [], error: "Couldn't load results.", onRetry: noop });
    assert.match(failed, /role="alert"/);
    assert.match(text(failed), /Try again/);
    const tied = [
      { id: "a", label: "One", traffic: 50, value: "4.3%" },
      { id: "b", label: "Two", traffic: 50, value: "4.4%" },
    ];
    assert.match(text(html({ status: "concluded", variants: tied, onExtend: noop })), /Inconclusive[\s\S]*Extend 7 days/);
    assert.match(text(html({ status: "stopped", variants: tied, onView: noop })), /Stopped/);
  });

  test("contract: contains avatar, delta, meter; the control and higher-is-better are written down", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/experimentcard.json", import.meta.url), "utf8"));
    for (const id of ["avatar", "delta", "meter"]) assert.ok(contract.contains.includes(id), id);
    assert.match(contract.props.variants.note, /first variant is the control/);
    assert.match(contract.props.variants.note, /value starts with the number/);
    assert.match(contract.props.variants.note, /higher is better/);
    assert.equal(contract.props.confidence.type, "number");
  });
});
