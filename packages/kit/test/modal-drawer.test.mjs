/**
 * Modal and Drawer redesign: the shared ModalCard header and footer (eyebrow, tone word, footerStart),
 * focus on the first field (not Close), AlertDialog confirmText and consequences, the inert page,
 * and focus restore when the opener is gone. Runs against the built kit (dist); `npm test` builds first.
 */
import assert from "node:assert/strict";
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

let dom;
let h;
let useState;
let act;
let createRoot;
let kit = {};
const mounted = [];

function installDom() {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
    PointerEvent: window.PointerEvent ?? window.MouseEvent,
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: window.requestAnimationFrame.bind(window),
    cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  };
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.ResizeObserver = ResizeObserverStub;
  globalThis.ResizeObserver = ResizeObserverStub;
  window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  globalThis.matchMedia = window.matchMedia;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

before(async () => {
  if (skip) return;
  installDom();
  const React = await import("react");
  h = React.createElement;
  useState = React.useState;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  for (const name of ["Modal", "Drawer", "AlertDialog", "ModalCard", "Button"]) {
    kit[name] = (await import(`../dist/ui/${name}/${name}.js`))[name];
  }
});

after(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
  dom.window.close();
});

async function render(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return {
    container,
    async unmount() {
      await act(async () => root.unmount());
      mounted.splice(mounted.indexOf(root), 1);
      container.remove();
    },
  };
}

async function press(key, options = {}) {
  const target = document.activeElement ?? document.body;
  let event;
  await act(async () => {
    event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options });
    target.dispatchEvent(event);
  });
  return event;
}

function Open({ kind, props, children }) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);
  if (kind === "AlertDialog") return h(kit.AlertDialog, { open, onCancel: close, onAction: close, ...props });
  return h(kit[kind], { open, onClose: close, ...props }, children);
}

const fields = () => [h("label", { key: "l", htmlFor: "due" }, "Due date"), h("input", { key: "i", id: "due" })];
const ask = () => h(kit.Button, { appearance: "outline", mode: "neutral", size: "sm", iconStart: "MessageCircle" }, "Ask about this");

describe("shared header and footer", { skip }, () => {
  for (const kind of ["Modal", "Drawer"]) {
    test(`${kind}: h2 title, eyebrow with tone word, footerStart before the actions, focus on the first field`, async () => {
      const view = await render(
        h(Open, {
          kind,
          props: {
            title: "Edit invoice INV-2042",
            description: "Change the due date or the amount.",
            eyebrow: "Invoices",
            tone: "warning",
            footerStart: ask(),
            footer: h(kit.Button, { size: "sm" }, "Save changes"),
          },
          children: fields(),
        }),
      );
      const dialog = document.querySelector('[role="dialog"]');
      const heading = dialog.querySelector("h2");
      assert.equal(heading.textContent, "Edit invoice INV-2042");
      assert.equal(dialog.getAttribute("aria-labelledby"), heading.id);
      assert.ok(dialog.textContent.includes("Warning · Invoices"), "tone word comes before the eyebrow");
      assert.ok(document.activeElement === dialog.querySelector("#due"), "focus starts on the first field, not Close");
      const buttons = [...dialog.querySelectorAll('[data-part="footer"] button')].map((b) => b.textContent);
      assert.deepEqual(buttons, ["Ask about this", "Save changes"], "footerStart comes first in the footer");
      await view.unmount();
    });
  }

  test("Modal with no field focuses the dialog itself", async () => {
    const view = await render(h(Open, { kind: "Modal", props: { title: "Plan details" }, children: h("p", null, "Pro, $49 a month.") }));
    assert.ok(document.activeElement === document.querySelector('[role="dialog"]'));
    await view.unmount();
  });

  test("standalone ModalCard: neutral eyebrow has no status word", async () => {
    const view = await render(h(kit.ModalCard, { title: "Edit invoice", eyebrow: "Billing · Invoices" }));
    const card = view.container.querySelector('[role="group"]');
    assert.ok(card.textContent.startsWith("Billing · Invoices"));
    assert.ok(!card.textContent.includes("Info"));
    await view.unmount();
  });
});

describe("AlertDialog", { skip }, () => {
  test("composes ModalCard: alertdialog, no Close, focus on Cancel, consequences as text", async () => {
    const view = await render(
      h(Open, {
        kind: "AlertDialog",
        props: {
          title: "Disconnect Stripe?",
          description: "Syncing stops right away.",
          tone: "warning",
          eyebrow: "Integrations",
          consequences: ["Invoices already in the ledger stay.", "You can reconnect later."],
          cancelLabel: "Keep connected",
          actionLabel: "Disconnect",
          actionVariant: "danger",
          size: "sm",
        },
      }),
    );
    const dialog = document.querySelector('[role="alertdialog"]');
    assert.equal(dialog.getAttribute("aria-modal"), "true");
    assert.equal(dialog.querySelector("h2").textContent, "Disconnect Stripe?");
    assert.ok(![...dialog.querySelectorAll("button")].some((b) => b.getAttribute("aria-label") === "Close"), "no Close");
    assert.equal(document.activeElement.textContent, "Keep connected");
    assert.deepEqual([...dialog.querySelectorAll("li")].map((li) => li.textContent), ["Invoices already in the ledger stay.", "You can reconnect later."]);
    assert.ok(dialog.textContent.includes("Warning · Integrations"));
    await view.unmount();
  });

  test("below 30rem it is a bottom sheet: Cancel then the action, stacked, not a joined ButtonGroup", async () => {
    const saved = window.matchMedia;
    window.matchMedia = (query) => ({ matches: query === "(max-width: 30rem)", media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    globalThis.matchMedia = window.matchMedia;
    try {
      const view = await render(
        h(Open, { kind: "AlertDialog", props: { title: "Leave without saving?", cancelLabel: "Keep editing", actionLabel: "Discard and leave", actionVariant: "danger" } }),
      );
      const dialog = document.querySelector('[role="alertdialog"]');
      const group = dialog.querySelector('[data-part="footer"] [role="group"]');
      assert.ok(group && group.getAttribute("data-nistha") !== "buttongroup", "plain group, not ButtonGroup");
      assert.deepEqual([...group.querySelectorAll("button")].map((b) => b.textContent), ["Keep editing", "Discard and leave"]);
      assert.ok(document.activeElement.textContent === "Keep editing", "focus starts on Cancel");
      assert.ok(dialog.parentElement.className.split(" ").length > 1, "overlay carries the sheet class");
      await view.unmount();
    } finally {
      window.matchMedia = saved;
      globalThis.matchMedia = saved;
    }
  });

  test("confirmText: focus starts in the field and the action waits for a match", async () => {
    const view = await render(
      h(Open, {
        kind: "AlertDialog",
        props: { title: "Delete workspace?", description: "This cannot be undone.", actionLabel: "Delete workspace", actionVariant: "danger", confirmText: "northwind" },
      }),
    );
    const dialog = document.querySelector('[role="alertdialog"]');
    const input = dialog.querySelector("input");
    const action = [...dialog.querySelectorAll("button")].find((b) => b.textContent === "Delete workspace");
    assert.ok(document.activeElement === input, "focus starts in the type-to-confirm field");
    assert.ok(dialog.querySelector(`label[for="${input.id}"]`).textContent.includes("northwind"), "field is labelled");
    assert.ok(action.disabled, "action is off until it matches");
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => {
      setValue.call(input, "northx");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    assert.equal(input.getAttribute("aria-invalid"), "true", "a typo is invalid");
    assert.ok(action.disabled);
    await act(async () => {
      setValue.call(input, "northwind");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    assert.ok(!action.disabled, "action turns on when it matches");
    await view.unmount();
  });
});

describe("page lock and focus restore", { skip }, () => {
  test("the page behind is inert while open and comes back on close", async () => {
    const page = document.createElement("main");
    page.innerHTML = "<h1>Invoices</h1>";
    document.body.appendChild(page);
    const view = await render(h(Open, { kind: "Drawer", props: { title: "INV-2042" }, children: fields() }));
    assert.ok(page.hasAttribute("inert"), "page is inert");
    assert.ok(!document.querySelector('[role="dialog"]').closest("[inert]"), "the dialog is not");
    await press("Escape");
    assert.ok(!page.hasAttribute("inert"), "inert is removed");
    await view.unmount();
    page.remove();
  });

  test("focus goes to the page heading when the opener is gone", async () => {
    const page = document.createElement("main");
    page.innerHTML = '<h1>Invoices</h1><button type="button">Edit</button>';
    document.body.appendChild(page);
    const opener = page.querySelector("button");
    opener.focus();
    const view = await render(h(Open, { kind: "Modal", props: { title: "Edit invoice" }, children: fields() }));
    opener.remove();
    await press("Escape");
    assert.ok(document.activeElement === page.querySelector("h1"));
    await view.unmount();
    page.remove();
  });
});

describe("Drawer description", { skip }, () => {
  test("a string is the aria-describedby text, as before", async () => {
    const view = await render(h(Open, { kind: "Drawer", props: { title: "Filters", description: "Narrow the list." } }, fields()));
    const dialog = document.querySelector('[role="dialog"]');
    const described = document.getElementById(dialog.getAttribute("aria-describedby"));
    assert.equal(described?.tagName, "P");
    assert.equal(described.textContent, "Narrow the list.");
    await view.unmount();
  });

  test("rich content renders as is and is not read as the description", async () => {
    const description = h("span", null, "3 unread ", h(kit.Button, { size: "sm", appearance: "ghost", mode: "neutral" }, "Mark all read"));
    const view = await render(h(Open, { kind: "Drawer", props: { title: "Notifications", description } }, fields()));
    const dialog = document.querySelector('[role="dialog"]');
    assert.ok(dialog.querySelector("header")?.textContent.includes("Mark all read"));
    assert.equal(dialog.getAttribute("aria-describedby"), null);
    await view.unmount();
  });

  test("the kit's description text inside rich content is the aria-describedby, not the Button beside it", async () => {
    const { OverlayDescriptionText } = await import("../dist/ui/ModalCard/ModalCardParts.js");
    const description = h("span", null, h(OverlayDescriptionText, null, "3 unread"), h(kit.Button, { size: "sm", appearance: "ghost", mode: "neutral" }, "Mark all read"));
    const view = await render(h(Open, { kind: "Drawer", props: { title: "Notifications", description } }, fields()));
    const dialog = document.querySelector('[role="dialog"]');
    const described = document.getElementById(dialog.getAttribute("aria-describedby"));
    assert.equal(described?.textContent, "3 unread");
    await view.unmount();
  });
});

describe("Drawer header and flushBelow", { skip }, () => {
  test("header replaces the visible title; the h2 title still names the dialog", async () => {
    const header = h("span", { "data-testid": "switcher" }, "Ledgerline");
    const view = await render(h(Open, { kind: "Drawer", props: { title: "Ledgerline", side: "left", size: "sm", header } }, fields()));
    const dialog = document.querySelector('[role="dialog"]');
    const title = document.getElementById(dialog.getAttribute("aria-labelledby"));
    assert.equal(title?.tagName, "H2");
    assert.equal(title.textContent, "Ledgerline");
    assert.match(title.className, /_titleHidden_/);
    assert.ok(dialog.querySelector('header [data-testid="switcher"]'), "the node sits in the header");
    assert.ok(dialog.querySelector('header button[aria-label="Close"]'), "Close stays beside it");
    assert.match(dialog.querySelector("header").className, /_headerNode_/);
    await view.unmount();
  });

  test("without header the title shows as before", async () => {
    const view = await render(h(Open, { kind: "Drawer", props: { title: "Filters" } }, fields()));
    const dialog = document.querySelector('[role="dialog"]');
    const title = document.getElementById(dialog.getAttribute("aria-labelledby"));
    assert.doesNotMatch(title.className, /_titleHidden_/);
    assert.doesNotMatch(dialog.querySelector("header").className, /_headerNode_/);
    await view.unmount();
  });

  test("flushBelow marks the overlay; off by default", async () => {
    const flush = await render(h(Open, { kind: "Drawer", props: { title: "Nav", side: "left", size: "sm", flushBelow: "md" } }, fields()));
    assert.match(document.querySelector('[role="dialog"]').parentElement.className, /_flushBelowMd_/);
    await flush.unmount();
    const plain = await render(h(Open, { kind: "Drawer", props: { title: "Nav", side: "left" } }, fields()));
    assert.doesNotMatch(document.querySelector('[role="dialog"]').parentElement.className, /_flushBelow/);
    await plain.unmount();
  });
});

describe("NotificationStack narrow Drawer", { skip }, () => {
  test("Mark all read sits in the Drawer description; only the unread count describes the dialog", async () => {
    const wide = window.matchMedia;
    const narrow = (query) => ({ matches: query.includes("max-width"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    window.matchMedia = narrow;
    globalThis.matchMedia = narrow;
    try {
      const { NotificationStack } = await import("../dist/ui/NotificationStack/NotificationStack.js");
      const items = [
        { id: "a", title: "Payment failed", createdAt: "09:42", read: false },
        { id: "b", title: "New sign-in", createdAt: "08:10", read: false },
        { id: "c", title: "Invoice paid", createdAt: "Yesterday", read: true },
      ];
      let marked = 0;
      const view = await render(h(NotificationStack, { items, defaultOpen: true, onMarkAll: () => (marked += 1) }));
      const dialog = document.querySelector('[role="dialog"]');
      const header = dialog.querySelector("header");
      const button = [...header.querySelectorAll("button")].find((b) => b.textContent.includes("Mark all read"));
      assert.ok(button, "Mark all read is in the Drawer header, not a bar in the body");
      assert.ok(![...dialog.querySelectorAll('[data-part="body"] button')].some((b) => b.textContent.includes("Mark all read")));
      const described = document.getElementById(dialog.getAttribute("aria-describedby"));
      assert.equal(described?.textContent, "2 unread");
      await act(async () => button.click());
      assert.equal(marked, 1);
      assert.ok(dialog.querySelector('[role="status"]')?.textContent.includes("All notifications marked read"));
      await view.unmount();
    } finally {
      window.matchMedia = wide;
      globalThis.matchMedia = wide;
    }
  });
});
