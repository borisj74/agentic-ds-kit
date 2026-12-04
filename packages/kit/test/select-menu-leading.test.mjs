/**
 * Leading avatar, status dot and icon on DropdownMenu rows and field triggers, and Select options.
 * Uses jsdom (kit devDependency). Runs against the built kit (dist); `npm test` builds first.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { after, afterEach, before, describe, test } from "node:test";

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
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  kit.DropdownMenu = (await import("../dist/ui/DropdownMenu/DropdownMenu.js")).DropdownMenu;
  kit.Select = (await import("../dist/ui/Select/Select.js")).Select;
  kit.Tag = (await import("../dist/ui/Tag/Tag.js")).Tag;
});

afterEach(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
});

after(() => {
  if (skip) return;
  dom.window.close();
});

async function render(props, component = kit.DropdownMenu) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(component, props)));
  return container;
}

async function openWith(props, component) {
  const container = await render(props, component);
  const trigger = container.querySelector("[aria-haspopup='menu']");
  await act(async () => trigger.click());
  return { container, trigger, menu: document.querySelector("[role='menu']") };
}


const people = [
  {
    heading: "Switch account",
    selection: "radio",
    items: [
      { id: "maya", label: "Maya Chen", description: "maya@northwind.com", avatar: { presence: "online" }, selected: true },
      { id: "sam", label: "Sam Patel", description: "sam@contoso.com", avatar: {} },
    ],
  },
];

const statuses = [
  {
    items: [
      { id: "paid", label: "Paid", dot: "success" },
      { id: "overdue", label: "Overdue", dot: "danger" },
      { id: "plain", label: "Plain" },
    ],
  },
];

function avatarIn(el) {
  return el.querySelector("[class*='_avatar_']");
}

describe("DropdownMenu item avatar", { skip }, () => {
  test("renders a hidden kit Avatar named by the label, sm in md menus", async () => {
    const { menu } = await openWith({ trigger: "Accounts", groups: people });
    const row = menu.querySelector("[data-id='sam']");
    const avatar = avatarIn(row);
    assert.ok(avatar, "Avatar rendered");
    assert.ok(avatar.closest("[aria-hidden]"), "Avatar is aria-hidden");
    assert.match(avatar.className, /_sm_/);
    assert.equal(avatar.getAttribute("aria-label"), "Sam Patel");
  });

  test("md avatar in lg menus", async () => {
    const { menu } = await openWith({ trigger: "Accounts", size: "lg", groups: people });
    assert.match(avatarIn(menu.querySelector("[data-id='sam']")).className, /_md_/);
  });

  test("sm menus: sm avatar, and only avatar rows take the 32px row class", async () => {
    const { menu } = await openWith({
      trigger: "Accounts",
      size: "sm",
      groups: [{ items: [{ id: "sam", label: "Sam Patel", avatar: {} }, { id: "plain", label: "Plain" }] }],
    });
    const row = menu.querySelector("[data-id='sam']");
    assert.match(avatarIn(row).className, /_sm_/);
    assert.match(row.className, /_itemsmAvatar_/);
    assert.doesNotMatch(menu.querySelector("[data-id='plain']").className, /_itemsmAvatar_/);
  });

  test("md menus never take the sm avatar row class", async () => {
    const { menu } = await openWith({ trigger: "Accounts", groups: people });
    assert.doesNotMatch(menu.querySelector("[data-id='sam']").className, /_itemsmAvatar_/);
  });

  test("presence word follows the label as text; description stays visible", async () => {
    const { menu } = await openWith({ trigger: "Accounts", groups: people });
    const row = menu.querySelector("[data-id='maya']");
    assert.match(row.textContent, /Maya Chen, Online/);
    assert.match(row.textContent, /maya@northwind\.com/);
    assert.equal(row.getAttribute("role"), "menuitemradio");
  });

  test("avatar wins over dot and icon", async () => {
    const { menu } = await openWith({
      trigger: "Mixed",
      groups: [{ items: [{ id: "x", label: "Xena", avatar: {}, dot: "info", icon: "User" }] }],
    });
    const row = menu.querySelector("[data-id='x']");
    assert.ok(avatarIn(row));
    assert.equal(row.querySelector("[class*='_dot_']")?.outerHTML ?? null, null);
    assert.equal(row.querySelector("svg.lucide-user, svg[class*='lucide']")?.outerHTML ?? null, null);
  });
});

describe("DropdownMenu item dot", { skip }, () => {
  test("renders a hidden 8px status dot; rows without one are unchanged", async () => {
    const { menu } = await openWith({ trigger: "Status", groups: statuses });
    const dot = menu.querySelector("[data-id='paid'] [class*='_dot_']");
    assert.ok(dot, "dot rendered");
    assert.ok(dot.closest("[aria-hidden]"), "dot is aria-hidden");
    assert.match(dot.className, /_success_/);
    assert.equal(menu.querySelector("[data-id='plain'] [class*='_dot_']")?.outerHTML ?? null, null);
  });

  test("Tag dot uses the same shared dot", async () => {
    const container = await render({ children: "Paid", dot: "success" }, kit.Tag);
    const dot = container.querySelector("[class*='_dot_']");
    assert.ok(dot && dot.getAttribute("aria-hidden") !== null);
    assert.match(dot.className, /_success_/);
  });
});

describe("Typeahead and search", { skip }, () => {
  test("typeahead matches the label, not the description", async () => {
    const { menu } = await openWith({ trigger: "Accounts", groups: people });
    await act(async () => {
      menu.querySelector("[data-id='maya']").dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
    });
    assert.equal(document.activeElement?.dataset.id, "sam");
  });

  test("search filters on the label only", async () => {
    const { menu } = await openWith({ trigger: "Accounts", searchable: true, groups: people });
    const input = menu.querySelector("input[type='search']");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => {
      setter.call(input, "contoso");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    assert.equal(document.querySelector("[data-id='sam']")?.outerHTML ?? null, null, "description is not searched");
  });
});

describe("Select option leading", { skip }, () => {
  const options = [
    { value: "ana", label: "Ana Ruiz", description: "ana@acme.com", avatar: { presence: "online" } },
    { value: "none", label: "Unassigned", icon: "UserMinus" },
    { value: "paid", label: "Paid", dot: "success" },
  ];

  test("options pass avatar, dot, icon and description to the rows", async () => {
    const { menu } = await openWith({ id: "a", options, placeholder: "Assign" }, kit.Select);
    assert.ok(avatarIn(menu.querySelector("[data-id='ana']")));
    assert.match(menu.querySelector("[data-id='ana']").textContent, /ana@acme\.com/);
    assert.ok(menu.querySelector("[data-id='paid'] [class*='_dot_']"));
    assert.ok(menu.querySelector("[data-id='none'] svg"));
  });

  test("single value: the picked option's avatar leads the trigger, hidden, with the presence word", async () => {
    const container = await render({ id: "b", options, defaultValue: "ana" }, kit.Select);
    const trigger = container.querySelector("[aria-haspopup='menu']");
    const avatar = avatarIn(trigger);
    assert.ok(avatar && avatar.closest("[aria-hidden]"));
    assert.match(avatar.className, /_sm_/);
    assert.match(trigger.textContent, /Ana Ruiz, Online/);
  });

  test("lg Select: md avatar on the trigger", async () => {
    const container = await render({ id: "g", size: "lg", options, defaultValue: "ana" }, kit.Select);
    assert.match(avatarIn(container.querySelector("[aria-haspopup='menu']")).className, /_md_/);
  });

  test("single value with a dot leads the trigger with the dot", async () => {
    const container = await render({ id: "c", options, defaultValue: "paid" }, kit.Select);
    const trigger = container.querySelector("[aria-haspopup='menu']");
    assert.ok(trigger.querySelector("[class*='_dot_']"));
  });

  test("placeholder and multiple show no leading mark", async () => {
    const empty = await render({ id: "d", options, placeholder: "Assign" }, kit.Select);
    const t1 = empty.querySelector("[aria-haspopup='menu']");
    assert.equal(avatarIn(t1), null);
    assert.equal(t1.querySelector("svg:not(:last-child)")?.outerHTML ?? null, null);
    const multi = await render({ id: "e", options, multiple: true, defaultValue: ["ana", "paid"] }, kit.Select);
    const t2 = multi.querySelector("[aria-haspopup='menu']");
    assert.equal(avatarIn(t2), null);
    assert.equal(t2.querySelector("[class*='_dot_']")?.outerHTML ?? null, null);
  });

  test("options without leading fields render as before", async () => {
    const { menu } = await openWith({ id: "f", options: [{ value: "a", label: "Apple" }] }, kit.Select);
    const row = menu.querySelector("[data-id='a']");
    assert.equal(avatarIn(row), null);
    assert.equal(row.querySelector("[class*='_dot_']")?.outerHTML ?? null, null);
  });
});

function tagsIn(container) {
  return [...container.querySelectorAll("[data-nistha='tag'], [class*='_tag_']")].filter(
    (el, i, all) => all.indexOf(el) === i && !all.some((other) => other !== el && other.contains(el)),
  );
}

describe("DropdownMenu triggerTags avatar and dot", { skip }, () => {
  const base = { trigger: "Pick", triggerStyle: "field", groups: statuses, onTriggerTagRemove() {} };

  test("avatar renders a kit Avatar on that Tag, hidden when named like the label", async () => {
    const container = await render({ ...base, triggerTags: [{ id: "ana", label: "Ana Ruiz", avatar: { name: "Ana Ruiz" } }] });
    const [tag] = tagsIn(container);
    const avatar = avatarIn(tag);
    assert.ok(avatar, "Avatar on the Tag");
    assert.ok(avatar.closest("[aria-hidden='true']"), "Avatar is aria-hidden");
  });

  test("dot renders a hidden status dot on that Tag", async () => {
    const container = await render({ ...base, triggerTags: [{ id: "paid", label: "Paid", dot: "success" }] });
    const dot = tagsIn(container)[0].querySelector("[class*='_dot_']");
    assert.ok(dot && dot.getAttribute("aria-hidden") !== null);
    assert.match(dot.className, /_success_/);
  });

  test("avatar wins over dot; plain items stay plain", async () => {
    const container = await render({
      ...base,
      triggerTags: [
        { id: "x", label: "Xena", avatar: { name: "Xena" }, dot: "info" },
        { id: "p", label: "Plain" },
      ],
    });
    const [both, plain] = tagsIn(container);
    assert.ok(avatarIn(both));
    assert.equal(both.querySelector("[class*='_dot_']")?.outerHTML ?? null, null);
    assert.equal(avatarIn(plain), null);
    assert.equal(plain.querySelector("[class*='_dot_']")?.outerHTML ?? null, null);
  });
});

describe("Select valueDisplay=tags leading", { skip }, () => {
  const options = [
    { value: "ana", label: "Ana Ruiz", avatar: { presence: "online", src: "/ana.png" } },
    { value: "lee", label: "Lee Park", avatar: {} },
    { value: "paid", label: "Paid", dot: "success" },
    { value: "none", label: "Unassigned", icon: "UserMinus" },
  ];

  async function renderTags(props) {
    const container = await render(
      { id: "t", options, multiple: true, valueDisplay: "tags", ...props },
      kit.Select,
    );
    return { container, tags: tagsIn(container), trigger: container.querySelector("[aria-haspopup='menu']") };
  }

  test("option avatar leads its Tag, named by the label, with the option src", async () => {
    const { tags } = await renderTags({ defaultValue: ["lee", "ana"] });
    const ana = tags.find((tag) => tag.textContent.includes("Ana Ruiz"));
    const lee = tags.find((tag) => tag.textContent.includes("Lee Park"));
    assert.ok(ana.querySelector("img[src='/ana.png'][alt='Ana Ruiz']"), "src passes through, named by the label");
    assert.equal(avatarIn(lee).getAttribute("aria-label"), "Lee Park");
    assert.match(avatarIn(lee).textContent, /LP/);
    assert.ok(avatarIn(ana).closest("[aria-hidden='true']"), "Avatar named like the Tag is hidden");
  });

  test("option dot leads its Tag; option icon is not shown on a Tag", async () => {
    const { tags } = await renderTags({ defaultValue: ["paid", "none"] });
    const paid = tags.find((tag) => tag.textContent.includes("Paid"));
    const none = tags.find((tag) => tag.textContent.includes("Unassigned"));
    assert.ok(paid.querySelector("[class*='_dot_']"));
    assert.equal(none.querySelector("svg:not([class*='lucide-x'])")?.outerHTML ?? null, null);
  });

  test("trigger name stays the joined labels with no presence word", async () => {
    const { trigger } = await renderTags({ defaultValue: ["ana", "paid"] });
    assert.equal(trigger.textContent.trim(), "Ana Ruiz, Paid");
  });

  test("maxVisible: only shown Tags carry marks and the +N Badge stays", async () => {
    const { container, tags } = await renderTags({ defaultValue: ["ana", "lee", "paid"], maxVisible: 2 });
    assert.equal(tags.length, 2);
    assert.equal(container.querySelectorAll("[class*='_dot_']").length, 0);
    assert.match(container.textContent, /\+1/);
  });
});
