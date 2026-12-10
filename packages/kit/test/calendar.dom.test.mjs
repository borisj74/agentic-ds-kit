/**
 * Calendar in a DOM: an event opens its card (kit Popover) beside it, focus lands on Edit, Escape
 * returns focus to the event; Delete asks inline; Edit shows the form with one primary Save; a Month
 * day adds an inline New event (Enter saves, Escape discards); Calendars is a Popover; no Drawer.
 * Uses jsdom (kit devDependency). Runs against the built kit (dist); CSS is stubbed.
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
let act;
let createRoot;
let Calendar;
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
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  ({ Calendar } = await import("../dist/ui/Calendar/Calendar.js"));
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

async function press(key) {
  const target = document.activeElement ?? document.body;
  let event;
  await act(async () => {
    event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
  });
  return event;
}

async function click(element) {
  await act(async () => element.click());
}

async function type(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

const dialogs = () => [...document.querySelectorAll('[role="dialog"]')];
const dialog = (name) => dialogs().find((node) => node.getAttribute("aria-label") === name) ?? null;
const eventButton = (container, title) =>
  [...container.querySelectorAll("[data-event-id]")].find((node) => node.getAttribute("aria-label")?.startsWith(title));
const buttonIn = (node, text) => [...node.querySelectorAll("button")].find((button) => button.textContent.trim() === text);

const calendars = [
  { id: "team", name: "Team", tone: "brand" },
  { id: "billing", name: "Billing", tone: "warning" },
];
const events = [
  { id: "review", title: "Design review", start: "2026-09-22T13:00", end: "2026-09-22T14:00", calendar: "team", note: "Walk through the invoice layout." },
  { id: "run", title: "Billing run", start: "2026-09-22T08:00", end: "2026-09-22T09:00", calendar: "billing" },
];

describe("Calendar cards", { skip }, () => {
  test("the card's when line shares one lowercase am/pm, or shows both when they differ", async () => {
    const mixed = [
      ...events,
      { id: "lunch", title: "Lunch talk", start: "2026-09-22T11:00", end: "2026-09-22T13:00", calendar: "team" },
      { id: "late", title: "Late call", start: "2026-09-22T23:00", end: "2026-09-23T01:30", calendar: "team" },
    ];
    const view = await render(h(Calendar, { calendars, defaultEvents: mixed, defaultView: "week", defaultDate: "2026-09-22" }));
    const when = async (title) => {
      await click(eventButton(view.container, title));
      const text = dialog(title).textContent;
      await press("Escape");
      return text;
    };
    assert.match(await when("Design review"), /Tue, Sep 22 · 1:00 – 2:00 pm/);
    assert.match(await when("Billing run"), /Tue, Sep 22 · 8:00 – 9:00 am/);
    assert.match(await when("Lunch talk"), /Tue, Sep 22 · 11:00 am – 1:00 pm/);
    assert.match(await when("Late call"), /Tue, Sep 22, 11:00 pm – Wed, Sep 23, 1:30 am/);
    await view.unmount();
  });

  test("an event opens its card beside it; focus on Edit; Escape returns focus to the event", async () => {
    const view = await render(h(Calendar, { calendars, defaultEvents: events, defaultView: "week", defaultDate: "2026-09-22" }));
    assert.equal(view.container.querySelector("[data-nistha='drawer'], [role='dialog']")?.outerHTML ?? null, null, "nothing open at first");
    const event = eventButton(view.container, "Design review");
    assert.equal(event.getAttribute("aria-haspopup"), "dialog");
    await click(event);
    const card = dialog("Design review");
    assert.ok(card, "card is a dialog named by the event title");
    assert.equal(event.getAttribute("aria-expanded"), "true");
    assert.match(card.textContent, /Team/);
    assert.match(card.textContent, /Walk through the invoice layout\./);
    assert.ok(document.activeElement === buttonIn(card, "Edit"), "first action is Edit, not Delete");
    assert.equal(card.querySelectorAll("button").length, 2, "Edit and Delete only");
    await press("Escape");
    assert.ok(dialog("Design review") === null, "card closed");
    assert.ok(document.activeElement === eventButton(view.container, "Design review"), "focus is where expected");
    await view.unmount();
  });

  test("Delete asks inline; Keep goes back; Delete removes the event", async () => {
    const changes = [];
    const view = await render(
      h(Calendar, { calendars, defaultEvents: events, defaultView: "week", defaultDate: "2026-09-22", onEventsChange: (next) => changes.push(next) }),
    );
    await click(eventButton(view.container, "Design review"));
    await click(buttonIn(dialog("Design review"), "Delete"));
    const card = dialog("Design review");
    assert.match(card.textContent, /Delete Design review\?/);
    assert.ok(document.activeElement === buttonIn(card, "Keep"), "focus on Keep");
    await click(buttonIn(card, "Keep"));
    assert.ok(document.activeElement === buttonIn(dialog("Design review"), "Delete"), "focus is where expected");
    await click(buttonIn(dialog("Design review"), "Delete"));
    await click(buttonIn(dialog("Design review"), "Delete"));
    assert.ok(dialog("Design review") === null, "card closed");
    assert.deepEqual(changes.at(-1).map((item) => item.id), ["run"]);
    await view.unmount();
  });

  test("Edit shows the form in the same card with one primary Save", async () => {
    const changes = [];
    const view = await render(
      h(Calendar, { calendars, defaultEvents: events, defaultView: "week", defaultDate: "2026-09-22", onEventsChange: (next) => changes.push(next) }),
    );
    await click(eventButton(view.container, "Design review"));
    await click(buttonIn(dialog("Design review"), "Edit"));
    const card = dialog("Design review");
    assert.match(card.textContent, /Edit event/);
    const title = card.querySelector('input[id$="-title"]');
    assert.ok(document.activeElement === title, "focus on Title");
    await type(title, "Design review v2");
    await click(buttonIn(card, "Save"));
    assert.equal(changes.at(-1).find((item) => item.id === "review").title, "Design review v2");
    assert.equal(dialogs().length, 0);
    assert.ok(document.activeElement === eventButton(view.container, "Design review v2"), "focus on the saved event");
    await view.unmount();
  });

  test("readOnly shows the card with no actions", async () => {
    const clicked = [];
    const view = await render(
      h(Calendar, { calendars, defaultEvents: events, defaultView: "week", defaultDate: "2026-09-22", readOnly: true, onEventClick: (ev) => clicked.push(ev.id) }),
    );
    await click(eventButton(view.container, "Billing run"));
    const card = dialog("Billing run");
    assert.ok(card);
    assert.equal(card.querySelectorAll("button").length, 0);
    assert.deepEqual(clicked, ["run"]);
    await view.unmount();
  });
});

describe("Calendar inline New event", { skip }, () => {
  test("a Month day adds a draft with the title focused; Enter saves an all-day event", async () => {
    const changes = [];
    const view = await render(
      h(Calendar, { calendars, defaultEvents: events, defaultView: "month", defaultDate: "2026-09-22", onEventsChange: (next) => changes.push(next) }),
    );
    await click(view.container.querySelector('[data-date="2026-09-24"]'));
    const card = dialog("New event");
    assert.ok(card, "New event card");
    const input = card.querySelector("input");
    assert.ok(document.activeElement === input, "focus is where expected");
    assert.ok(buttonIn(card, "More options"));
    assert.match(card.textContent, /Enter\s*save/);
    await type(input, "Pricing sync");
    await press("Enter");
    assert.equal(dialogs().length, 0);
    const saved = changes.at(-1).find((item) => item.title === "Pricing sync");
    assert.deepEqual({ start: saved.start, end: saved.end, allDay: saved.allDay, calendar: saved.calendar }, {
      start: "2026-09-24",
      end: "2026-09-24",
      allDay: true,
      calendar: "team",
    });
    await view.unmount();
  });

  test("Escape discards the draft and focus goes back to the day", async () => {
    const changes = [];
    const view = await render(
      h(Calendar, { calendars, defaultEvents: events, defaultView: "month", defaultDate: "2026-09-22", onEventsChange: (next) => changes.push(next) }),
    );
    const day = view.container.querySelector('[data-date="2026-09-22"]');
    day.focus();
    await press("Enter");
    assert.ok(dialog("New event"));
    await press("Escape");
    assert.equal(dialogs().length, 0);
    assert.equal(changes.length, 0);
    assert.ok(document.activeElement === view.container.querySelector('[data-date="2026-09-22"]'), "focus is where expected");
    await view.unmount();
  });

  test("More options shows the full form in the same card", async () => {
    const view = await render(h(Calendar, { calendars, defaultEvents: events, defaultView: "month", defaultDate: "2026-09-22" }));
    await click(view.container.querySelector('[data-date="2026-09-24"]'));
    await type(dialog("New event").querySelector("input"), "Pricing sync");
    await click(buttonIn(dialog("New event"), "More options"));
    const card = dialog("New event");
    const title = card.querySelector('input[id$="-title"]');
    assert.equal(title.value, "Pricing sync", "title carries over");
    assert.ok(document.activeElement === title, "focus is where expected");
    assert.ok(buttonIn(card, "Save") && buttonIn(card, "Cancel"));
    await view.unmount();
  });

  test("Picking from a Select in the card keeps the card open", async () => {
    const view = await render(h(Calendar, { calendars, defaultEvents: events, defaultView: "week", defaultDate: "2026-09-22" }));
    await click(view.container.querySelector('button[aria-label="New event"]'));
    await click(buttonIn(dialog("New event"), "More options"));
    const byLabel = (card, text) => {
      const label = [...card.querySelectorAll("label")].find((node) => node.textContent.trim() === text);
      return card.querySelector(`[id="${label.htmlFor}"]`);
    };
    const trigger = byLabel(dialog("New event"), "Start time");
    await click(trigger);
    const option = [...document.querySelectorAll('[role="option"], [role="menuitemradio"], [role="menuitem"]')].find(
      (node) => node.textContent.trim() === "1:00 PM",
    );
    assert.ok(option, "the time list is open");
    assert.ok(!dialog("New event").contains(option), "the list is portaled outside the card");
    await act(async () => {
      option.dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true }));
      option.click();
    });
    const card = dialog("New event");
    assert.ok(card, "the card stays open");
    assert.match(byLabel(card, "Start time").textContent, /1:00 PM/);
    await view.unmount();
  });
});

describe("Calendar Calendars popover", { skip }, () => {
  test("Calendars opens a Popover of switches; a switch applies at once", async () => {
    const view = await render(h(Calendar, { calendars, defaultEvents: events, defaultView: "week", defaultDate: "2026-09-22" }));
    const trigger = buttonIn(view.container, "Calendars");
    assert.equal(trigger.getAttribute("aria-haspopup"), "dialog");
    await click(trigger);
    const panel = dialog("Calendars");
    assert.ok(panel);
    assert.ok(buttonIn(panel, "Done") === undefined, "no Done button");
    const billing = [...panel.querySelectorAll('[role="switch"]')].find((node) => node.id === "calendar-source-billing");
    await click(billing);
    assert.ok(eventButton(view.container, "Billing run") === undefined, "Billing hidden right away");
    await press("Escape");
    assert.ok(dialog("Calendars") === null, "card closed");
    assert.ok(document.activeElement === buttonIn(view.container, "Calendars"), "focus is where expected");
    await view.unmount();
  });
});
