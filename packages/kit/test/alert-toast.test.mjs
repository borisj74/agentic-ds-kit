/**
 * Alert and Toast: the shared header (eyebrow, timestamp, Dismiss), Alert placement and actions,
 * Toast size, progress and the danger default (stays open). Alert renders on the server; Toast
 * portals, so it runs in jsdom (kit devDependency). Runs against the built kit (dist); `npm test`
 * builds first. CSS imports are stubbed.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { after, before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  JSDOM = null;
}
const skip = JSDOM ? false : "jsdom is not installed";

const noop = () => {};
let h;
let renderToStaticMarkup;
let Alert;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Alert } = await import("../dist/ui/Alert/Alert.js"));
});

describe("Alert", () => {
  test("defaults to the page placement with no header, as before", () => {
    const html = renderToStaticMarkup(h(Alert, { variant: "success", title: "Saved" }, "Your changes are live."));
    assert.match(html, /role="status"/);
    assert.doesNotMatch(html, /Dismiss/);
    assert.doesNotMatch(html, /<button/);
  });

  test("header shows eyebrow, timestamp and a Dismiss Button", () => {
    const html = renderToStaticMarkup(
      h(
        Alert,
        { variant: "warning", placement: "inline", eyebrow: "Billing", timestamp: "Nov 20", title: "Card expires on Dec 12", onDismiss: noop },
        "Update the card before then or the workspace pauses.",
      ),
    );
    // A warning on page load is a polite status, not an interruption.
    assert.match(html, /role="status"/);
    assert.doesNotMatch(html, /role="alert"/);
    // Tone word, then the eyebrow: "Warning · Billing".
    assert.ok(html.indexOf(">Warning<") >= 0, "tone word shows");
    assert.ok(html.indexOf(">Warning<") < html.indexOf(">Billing<"), "tone word comes before the eyebrow");
    assert.match(html, />·</);
    assert.match(html, />Nov 20</);
    assert.match(html, /aria-label="Dismiss"/);
  });

  test("renders action then secondaryAction as kit Buttons", () => {
    const html = renderToStaticMarkup(
      h(
        Alert,
        {
          variant: "danger",
          placement: "inline",
          title: "Export failed",
          action: { label: "Try again", onClick: noop },
          secondaryAction: { label: "View log", onClick: noop },
        },
        "The file store did not answer. Your data is safe.",
      ),
    );
    assert.match(html, /role="alert"/, "danger stays role=alert");
    assert.match(html, />Error</, "danger reads Error");
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    assert.equal(buttons.length, 2);
    assert.ok(html.indexOf("Try again") < html.indexOf("View log"));
  });

  test("page action with appearance outline matches the inline outline Button; no children renders no body", () => {
    const button = (html) => (html.match(/<button[^>]*>/) ?? [""])[0];
    const solid = renderToStaticMarkup(h(Alert, { variant: "danger", title: "Not saved", action: { label: "Go to VAT number", onClick: noop } }));
    const outline = renderToStaticMarkup(
      h(Alert, { variant: "danger", title: "Not saved", action: { label: "Go to VAT number", onClick: noop, appearance: "outline" } }),
    );
    const inline = renderToStaticMarkup(
      h(Alert, { variant: "danger", placement: "inline", title: "Not saved", action: { label: "Go to VAT number", onClick: noop } }),
    );
    assert.notEqual(button(solid), button(outline), "outline changes the page action");
    assert.equal(button(outline), button(inline), "same outline neutral Button as inline");
    assert.equal((outline.match(/<p/g) ?? []).length, 1, "title only, no empty body paragraph");
  });

  test("action and secondaryAction icons lead their Buttons, aria-hidden; no icon by default", () => {
    const buttons = (html) => html.match(/<button[\s\S]*?<\/button>/g) ?? [];
    const html = renderToStaticMarkup(
      h(Alert, {
        variant: "danger",
        title: "Couldn’t load invoices",
        action: { label: "Retry", onClick: noop, appearance: "outline", icon: "RotateCcw" },
        secondaryAction: { label: "Open status page", onClick: noop, icon: "ExternalLink" },
      }),
    );
    const [retry, status] = buttons(html);
    assert.match(retry, /<svg[^>]*lucide-rotate-ccw[^>]*aria-hidden="true"[\s\S]*<span>Retry<\/span>/);
    assert.ok(retry.indexOf("<svg") < retry.indexOf("Retry"), "the icon comes before the label");
    assert.match(status, /<svg[^>]*aria-hidden="true"[\s\S]*Open status page/);
    const plain = renderToStaticMarkup(h(Alert, { variant: "danger", title: "Not saved", action: { label: "Retry", onClick: noop } }));
    assert.ok(!buttons(plain)[0].includes("<svg"), "no icon without action.icon");
  });

  test("detail renders between the body and the actions on page; inline ignores it", () => {
    const detail = h("ul", { "data-detail": "" }, h("li", null, "Retried the payment"));
    const props = { variant: "warning", title: "INV-1048 is 6 days late", action: { label: "Email Priya Shah", onClick: noop, appearance: "outline" } };
    const page = renderToStaticMarkup(h(Alert, props, "The card expired."));
    const withDetail = renderToStaticMarkup(h(Alert, { ...props, detail }, "The card expired."));
    assert.ok(!page.includes("data-detail"), "no detail by default");
    const body = withDetail.indexOf("The card expired.");
    const list = withDetail.indexOf("data-detail");
    const button = withDetail.indexOf("<button");
    assert.ok(body < list && list < button, "body, then detail, then actions");
    const warn = console.warn;
    const warned = [];
    console.warn = (message) => warned.push(message);
    try {
      const inline = renderToStaticMarkup(h(Alert, { ...props, placement: "inline", detail }, "The card expired."));
      assert.ok(!inline.includes("data-detail"), "inline ignores detail");
    } finally {
      console.warn = warn;
    }
    assert.ok(warned.some((message) => String(message).includes("detail")), "inline detail warns in development");
  });
});

describe("Alert labels", () => {
  test("the tone word comes from KitLabelsProvider", async () => {
    const { KitLabelsProvider } = await import("../dist/ui/shared/labels.js");
    const html = renderToStaticMarkup(
      h(KitLabelsProvider, { labels: { warning: "Avertissement" } }, h(Alert, { variant: "warning", eyebrow: "Facturation" }, "Mettez la carte à jour.")),
    );
    assert.match(html, />Avertissement</);
  });
});

describe("Toast", { skip }, () => {
  let dom;
  let act;
  let createRoot;
  let Toast;
  let root;

  before(async () => {
    dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
    const { window } = dom;
    for (const [key, value] of Object.entries({
      window,
      document: window.document,
      navigator: window.navigator,
      HTMLElement: window.HTMLElement,
      Node: window.Node,
      Element: window.Element,
      Event: window.Event,
      MouseEvent: window.MouseEvent,
      MutationObserver: window.MutationObserver,
      getComputedStyle: window.getComputedStyle.bind(window),
      requestAnimationFrame: window.requestAnimationFrame.bind(window),
      cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
    })) {
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    }
    window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    act = (await import("react")).act;
    ({ createRoot } = await import("react-dom/client"));
    ({ Toast } = await import("../dist/ui/Toast/Toast.js"));
    const container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  after(async () => {
    if (root) await act(async () => root.unmount());
    dom?.window.close();
  });

  const card = () => document.querySelector("#agentic-ds-kit-toasts [aria-labelledby]");

  test("danger stays open by default: no countdown bar", async () => {
    await act(async () => root.render(h(Toast, { open: true, onClose: noop, status: "danger", title: "Couldn't send reminders" })));
    assert.equal(card().getAttribute("role"), "alert");
    assert.equal(card().querySelector('[aria-hidden="true"] > span[style*="animation-duration"]')?.outerHTML ?? null, null);
  });

  test("success counts down by default", async () => {
    await act(async () => root.render(h(Toast, { open: true, onClose: noop, status: "success", title: "3 invoices archived" })));
    assert.ok(card().querySelector('span[style*="animation-duration: 5000ms"]'));
  });

  test("past three, older toasts are hidden, paused and out of the live region", async () => {
    let closed = 0;
    const onClose = () => {
      closed += 1;
    };
    const titles = ["One", "Two", "Three", "Four"];
    await act(async () =>
      root.render(
        h(
          "div",
          null,
          titles.map((title) => h(Toast, { key: title, open: true, onClose, title, duration: 40 })),
        ),
      ),
    );
    const cards = [...document.querySelectorAll("#agentic-ds-kit-toasts [aria-labelledby]")];
    assert.equal(cards.length, 4);
    const oldest = cards.find((card) => card.textContent.includes("One"));
    assert.equal(oldest.hidden, true, "the oldest is hidden");
    assert.equal(oldest.getAttribute("role"), null, "the hidden one has no live role");
    assert.equal(oldest.getAttribute("aria-live"), null);
    for (const card of cards.filter((c) => c !== oldest)) {
      assert.equal(card.hidden, false);
      assert.equal(card.getAttribute("role"), "status");
    }
    await act(async () => new Promise((resolve) => setTimeout(resolve, 120)));
    // The three visible ones timed out; the hidden one was paused, so it is still waiting.
    assert.equal(closed, 3);
    await act(async () => root.render(h("div", null)));
  });

  test("closing keeps the toast for its exit (inert, exiting class), then removes it", async () => {
    // A real exit timing, so the test has to wait for it.
    document.documentElement.style.setProperty("--motion-exit-duration", "60ms");
    await act(async () => root.render(h(Toast, { open: true, onClose: noop, title: "Invoice sent", duration: 0 })));
    assert.ok(card());
    await act(async () => root.render(h(Toast, { open: false, onClose: noop, title: "Invoice sent", duration: 0 })));
    const leaving = card();
    assert.ok(leaving, "still there while it exits");
    assert.ok(leaving.hasAttribute("inert"));
    assert.match(leaving.className, /_exiting_/);
    // Wait for the exit to finish.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 120)));
    assert.equal(card(), null);
    document.documentElement.style.removeProperty("--motion-exit-duration");
  });

  test("default toast is unchanged: status icon, one action, no Avatar", async () => {
    await act(async () =>
      root.render(h(Toast, { open: true, onClose: noop, title: "Saved successfully", actionLabel: "Undo", onAction: noop })),
    );
    const buttons = [...card().querySelectorAll("button")];
    assert.deepEqual(
      buttons.map((b) => b.textContent || b.getAttribute("aria-label")),
      ["Undo", "Dismiss"],
    );
    assert.equal(card().querySelector("img")?.outerHTML ?? null, null);
    assert.equal(card().querySelector('[role="img"]')?.outerHTML ?? null, null);
    assert.ok(card().querySelector('svg[aria-hidden="true"]'), "status icon shows");
  });

  test("secondaryAction is a second ghost Button after the action, before Dismiss, and closes the toast", async () => {
    const calls = [];
    const onClose = () => calls.push("close");
    await act(async () =>
      root.render(
        h(Toast, {
          open: true,
          onClose,
          title: "Invoice deleted",
          actionLabel: "Undo",
          onAction: () => calls.push("undo"),
          secondaryAction: { label: "View trash", onClick: () => calls.push("trash") },
        }),
      ),
    );
    const buttons = [...card().querySelectorAll("button")];
    assert.deepEqual(
      buttons.map((b) => b.textContent || b.getAttribute("aria-label")),
      ["Undo", "View trash", "Dismiss"],
      "DOM (and tab) order: action, secondaryAction, Dismiss",
    );
    assert.equal(buttons[1].className, buttons[0].className, "same Button look as the action");
    await act(async () => buttons[1].click());
    assert.deepEqual(calls, ["trash", "close"]);
  });

  test("secondaryAction without actionLabel renders nothing", async () => {
    const warn = console.warn;
    console.warn = noop;
    try {
      await act(async () =>
        root.render(h(Toast, { open: true, onClose: noop, title: "Saved", secondaryAction: { label: "View", onClick: noop } })),
      );
    } finally {
      console.warn = warn;
    }
    assert.doesNotMatch(card().textContent, /View/);
    assert.equal(card().querySelectorAll("button").length, 1, "only Dismiss");
  });

  test("avatar replaces the status icon, is aria-hidden, and the title names the person", async () => {
    await act(async () =>
      root.render(
        h(Toast, {
          open: true,
          onClose: noop,
          title: "Maya Chen mentioned you",
          avatar: { name: "Maya Chen" },
          icon: "Upload",
          actionLabel: "Reply",
          onAction: noop,
          secondaryAction: { label: "View", onClick: noop },
        }),
      ),
    );
    const avatar = card().querySelector('[role="img"][aria-label="Maya Chen"]');
    assert.ok(avatar, "kit Avatar renders with the name");
    assert.ok(avatar.closest('[aria-hidden="true"]'), "Avatar is hidden from the live region");
    assert.match(avatar.textContent, /MC/);
    // Avatar wins over icon: no Lucide icon besides Dismiss's X.
    assert.equal(card().querySelectorAll("svg").length, 1);
    const title = document.getElementById(card().getAttribute("aria-labelledby"));
    assert.match(title.textContent, /Maya Chen/, "the title carries the name");
  });

  test("lg toast uses Avatar lg; sm and md use md", async () => {
    await act(async () =>
      root.render(h(Toast, { open: true, onClose: noop, size: "lg", title: "Maya Chen replied", avatar: { name: "Maya Chen" } })),
    );
    assert.match(card().querySelector('[role="img"]').className, /_lg_/);
    await act(async () =>
      root.render(h(Toast, { open: true, onClose: noop, size: "sm", title: "Maya Chen replied", avatar: { name: "Maya Chen" } })),
    );
    assert.match(card().querySelector('[role="img"]').className, /_md_/);
  });

  test("icon replaces the status mark and keeps the status color class", async () => {
    await act(async () =>
      root.render(h(Toast, { open: true, onClose: noop, status: "success", title: "File uploaded", icon: "Upload" })),
    );
    assert.match(card().className, /_success_/);
    assert.ok(card().querySelector('svg.lucide-upload[aria-hidden="true"]'), "Upload icon renders");
    assert.equal(card().querySelector("svg.lucide-circle-check")?.outerHTML ?? null, null, "no status check");
  });

  test("danger keeps role=alert with two actions", async () => {
    await act(async () =>
      root.render(
        h(Toast, {
          open: true,
          onClose: noop,
          status: "danger",
          title: "Couldn't send reminders",
          actionLabel: "Try again",
          onAction: noop,
          secondaryAction: { label: "View log", onClick: noop },
        }),
      ),
    );
    assert.equal(card().getAttribute("role"), "alert");
    assert.equal(card().querySelectorAll("button").length, 3);
  });

  test("contract: the avatar is aria-hidden, so the title must name the person", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/toast.json", import.meta.url), "utf8"));
    assert.ok(contract.props.avatar && contract.props.secondaryAction && contract.props.icon);
    assert.ok(contract.doNot.some((rule) => /name out of the title/.test(rule)));
    assert.ok(contract.a11y.requirements.some((rule) => /avatar is decorative \(aria-hidden\)/.test(rule)));
    assert.ok(contract.doNot.some((rule) => /more than two actions/.test(rule)));
    assert.ok(contract.doNot.some((rule) => /Dismiss action/.test(rule)));
    assert.ok(contract.doNot.some((rule) => /avatar with status warning or danger/.test(rule)));
  });

  test("progress shows a named progressbar instead of the countdown", async () => {
    await act(async () =>
      root.render(h(Toast, { open: true, onClose: noop, title: "Exporting invoices", progress: 42.4, timestamp: "Now", size: "lg" })),
    );
    const bar = card().querySelector('[role="progressbar"]');
    assert.ok(bar);
    assert.equal(bar.getAttribute("aria-valuenow"), "42");
    assert.equal(bar.getAttribute("aria-labelledby"), card().getAttribute("aria-labelledby"));
    assert.equal(card().querySelector('span[style*="animation-duration"]')?.outerHTML ?? null, null);
    assert.match(card().textContent, /Now/);
  });
});
