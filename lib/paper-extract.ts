/**
 * Turns rendered boards on /frame/components/[slug] into Paper-ready HTML (inline styles, flex,
 * no margins), with computed values mapped back to the synced token names. The paper-design and
 * component-board skills call `window.__paperBoards()` in the browser and pass each `html` to
 * Paper's write_html. Runs in the browser only.
 *
 * Token mapping: a computed value is matched against the Paper token snapshot by property family
 * (backgrounds prefer --bg-*, text colour --text-*, borders --line-*, gaps and padding --space-*,
 * corners --radius-*). A value with no token stays literal and is listed in `untokened` so the
 * skill can report it instead of drawing it as if it were a token.
 */

export type SnapshotToken = { name: string; type: string; value: string | number; alias?: string };

export type ExtractedBoard = {
  name: string;
  theme: string;
  width: number;
  height: number;
  html: string;
  untokened: string[];
};

type Family = { type: string; prefer: RegExp[] };

const FAMILIES: Record<string, Family> = {
  "background-color": { type: "color", prefer: [/^--bg-/, /^--(primary|danger|caution|success|info)-(base|subtle|hover|active)/, /^--surface-/, /^--action-/] },
  color: { type: "color", prefer: [/^--text-/, /^--(primary|danger|caution|success|info)-fg/, /^--icon-/, /^--(primary|danger|caution|success|info)-base/] },
  "border-color": { type: "color", prefer: [/^--line-/, /^--border-/, /^--(primary|danger|caution|success|info)-line/, /^--(primary|danger|caution|success|info)-base/] },
  gap: { type: "spacing", prefer: [/^--space-\d+$/, /^--space-/] },
  padding: { type: "spacing", prefer: [/^--space-\d+$/, /^--space-/] },
  "border-radius": { type: "radius", prefer: [/^--radius-(xs|sm|md|lg|xl|2xl|3xl|full)$/, /^--radius-/] },
  "font-size": { type: "fontSize", prefer: [/^--type-size-(ui|body|heading)-/, /^--type-size-/] },
  "line-height": { type: "lineHeight", prefer: [/^--type-line-(ui|body|heading)-/, /^--type-line-/] },
  "letter-spacing": { type: "letterSpacing", prefer: [/^--type-tracking-/] },
  "font-weight": { type: "fontWeight", prefer: [/^--type-weight-(body|label|heading)$/, /^--type-weight-/, /^--font-weight-/] },
};

function rgbaKey(value: string): string | null {
  const probe = document.createElement("span");
  probe.style.color = value;
  if (!probe.style.color) return null;
  document.body.appendChild(probe);
  const out = getComputedStyle(probe).color;
  probe.remove();
  return out.replace(/\s+/g, "");
}

function tokenIndex(tokens: SnapshotToken[], theme: string) {
  const byType = new Map<string, Map<string, string[]>>();
  const plain = (t: SnapshotToken): string => {
    if (!t.alias) return String(t.value);
    const target = tokens.find((x) => x.name === t.alias);
    return target ? plain(target) : String(t.value);
  };
  for (const token of tokens) {
    const dark = token.name.startsWith("--dark-");
    if (theme === "dark" ? false : dark) continue;
    let key = plain(token);
    if (token.type === "color") key = rgbaKey(key) ?? key;
    const map = byType.get(token.type) ?? new Map<string, string[]>();
    const list = map.get(key) ?? [];
    list.push(token.name);
    map.set(key, list);
    byType.set(token.type, map);
  }
  // On dark boards a --dark-x token wins over its light twin with the same value.
  return { byType, theme, names: new Set(tokens.map((t) => t.name)) };
}

function pick(names: string[], family: Family, theme: string): string {
  const base = (n: string) => (n.startsWith("--dark-") ? `--${n.slice(7)}` : n);
  const ordered = [...names].sort((a, b) => {
    if (theme === "dark" && a.startsWith("--dark-") !== b.startsWith("--dark-")) return a.startsWith("--dark-") ? -1 : 1;
    const rank = (n: string) => {
      const i = family.prefer.findIndex((re) => re.test(base(n)));
      return i < 0 ? family.prefer.length : i;
    };
    return rank(a) - rank(b) || a.length - b.length;
  });
  return ordered[0];
}

function toToken(prop: string, value: string, index: ReturnType<typeof tokenIndex>, untokened: Set<string>, el?: Element, cssProp?: string): string {
  const family = FAMILIES[prop];
  if (!family || !value || value === "normal" || value === "0px" || value === "none") return value;
  if (family.type === "color" && /rgba\(0, 0, 0, 0\)|transparent/.test(value)) return "transparent";
  const key = family.type === "color" ? value.replace(/\s+/g, "") : family.type === "fontWeight" ? String(Number(value)) : value;
  const names = index.byType.get(family.type)?.get(key);
  if (!names?.length) {
    untokened.add(`${prop}: ${value}`);
    return value;
  }
  if (el) {
    const authored = authoredToken(el, cssProp ?? prop, index.names);
    if (authored) {
      const dark = `--dark-${authored.slice(2)}`;
      if (index.theme === "dark" && names.includes(dark)) return `var(${dark})`;
      if (names.includes(authored)) return `var(${authored})`;
    }
  }
  return `var(${pick(names, family, index.theme)})`;
}

let ruleCache: CSSStyleRule[] | null = null;

/** Every style rule on the page, including ones inside @media, @supports and @layer blocks. */
function styleRules(): CSSStyleRule[] {
  if (ruleCache) return ruleCache;
  const out: CSSStyleRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) out.push(rule);
      const nested = (rule as CSSGroupingRule).cssRules;
      if (nested) walk(nested);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walk(sheet.cssRules);
    } catch {
      // cross-origin sheet
    }
  }
  ruleCache = out;
  return out;
}

function safeMatches(el: Element, selector: string): boolean {
  try {
    return selector.length > 0 && el.matches(selector);
  } catch {
    return false;
  }
}

/** The last declared value of `prop` on `el` (rule order, then inline), or "". */
const matchCache = new WeakMap<Element, CSSStyleRule[]>();

function matchingRules(el: Element): CSSStyleRule[] {
  let rules = matchCache.get(el);
  if (!rules) {
    rules = styleRules().filter((rule) => safeMatches(el, rule.selectorText));
    matchCache.set(el, rules);
  }
  return rules;
}

function declared(el: Element, prop: string): string {
  let value = "";
  for (const rule of matchingRules(el)) {
    const v = rule.style.getPropertyValue(prop);
    if (v) value = v;
  }
  const inline = el instanceof HTMLElement ? el.style.getPropertyValue(prop) : "";
  return inline || value;
}

/** Follows the `var(--x)` the CSS actually uses for `prop` until it reaches a synced token. */
function authoredToken(el: Element, prop: string, tokenNames: Set<string>): string | null {
  const inherited = /^(color|font-|line-height|letter-spacing)/.test(prop);
  let first = declared(el, prop);
  for (let node = el.parentElement; inherited && !first && node; node = node.parentElement) first = declared(node, prop);
  let name = first.match(/var\((--[\w-]+)/)?.[1];
  for (let hop = 0; name && hop < 8; hop += 1) {
    if (tokenNames.has(name)) return name;
    let value = "";
    for (let node: Element | null = el; node && !value; node = node.parentElement) value = declared(node, name);
    if (!value) {
      value = getComputedStyle(document.documentElement).getPropertyValue(name) ? declared(document.documentElement, name) : "";
    }
    name = value.match(/var\((--[\w-]+)/)?.[1];
  }
  return null;
}

function applyForced(root: Element, force: string): () => void {
  const pseudo = force === "hover" ? ":hover" : ":focus-visible";
  const touched: [HTMLElement, string][] = [];
  const elements = [root, ...Array.from(root.querySelectorAll("*"))].filter((el): el is HTMLElement => el instanceof HTMLElement);
  for (const el of elements) {
    touched.push([el, el.getAttribute("style") ?? ""]);
    // Read the end state, not a frame of the transition.
    el.style.setProperty("transition", "none");
  }
  for (const rule of styleRules()) {
    if (!rule.selectorText.includes(pseudo)) continue;
    const selectors = rule.selectorText
      .split(",")
      // `:not(:hover)` means the opposite state, so those selectors are skipped.
      .filter((sel) => sel.includes(pseudo) && !sel.includes(`:not(${pseudo}`))
      .map((sel) => sel.split(pseudo).join("").trim());
    for (const el of elements) {
      if (!selectors.some((sel) => safeMatches(el, sel))) continue;
      // cssText keeps shorthands written with var() (e.g. `outline`), whose longhands read empty.
      el.style.cssText += `;${rule.style.cssText}`;
    }
  }
  return () => {
    for (const [el, style] of touched.reverse()) el.setAttribute("style", style);
  };
}

/**
 * Layout size, ignoring transforms. getBoundingClientRect() measures a spinning icon mid-turn
 * (a 16px glyph at 45° reads as ~22px), so boxes come from offset sizes and SVGs from their
 * computed width and height.
 */
function layoutSize(el: Element): { width: number; height: number } {
  if (el instanceof HTMLElement) return { width: el.offsetWidth, height: el.offsetHeight };
  const cs = getComputedStyle(el);
  const width = parseFloat(cs.width);
  const height = parseFloat(cs.height);
  if (Number.isFinite(width) && Number.isFinite(height)) return { width, height };
  const rect = el.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function styleOf(el: Element, index: ReturnType<typeof tokenIndex>, untokened: Set<string>, leaf: boolean): string {
  const cs = getComputedStyle(el);
  const rect = layoutSize(el);
  const out: string[] = [];
  const add = (prop: string, value: string) => {
    if (value && value !== "normal" && value !== "none" && value !== "0px" && value !== "auto") out.push(`${prop}: ${value}`);
  };
  const isFlex = cs.display.includes("flex");
  if (!leaf) {
    out.push("display: flex");
    out.push(`flex-direction: ${isFlex ? cs.flexDirection : "column"}`);
    if (isFlex) {
      add("align-items", cs.alignItems);
      add("justify-content", cs.justifyContent);
      if (cs.flexWrap === "wrap") out.push("flex-wrap: wrap");
    }
    add("gap", toToken("gap", cs.columnGap, index, untokened, el, "column-gap"));
  }
  out.push(`width: ${Math.round(rect.width)}px`);
  if (!leaf) out.push(`height: ${Math.round(rect.height)}px`);
  out.push("flex-shrink: 0");
  // A borderless element padded by a space token plus a 1px border width (Ghost buttons pad
  // `calc(var(--button-pad) + var(--border-control))` to stand in for the edge they don't draw)
  // is drawn as a 1px transparent border and the token padding: the same box, tokens only.
  const ghostEdge = new Set<string>();
  for (const side of ["top", "right", "bottom", "left"]) {
    const raw = cs.getPropertyValue(`padding-${side}`);
    const spacing = index.byType.get("spacing");
    const borderless = cs.getPropertyValue(`border-${side}-width`) === "0px";
    const plusOne = `${parseFloat(raw) - 1}px`;
    if (borderless && parseFloat(raw) > 1 && !spacing?.get(raw) && spacing?.get(plusOne)) {
      ghostEdge.add(side);
      add(`padding-${side}`, toToken("padding", plusOne, index, untokened));
    } else {
      add(`padding-${side}`, toToken("padding", raw, index, untokened, el, `padding-${side}`));
    }
  }
  const bg = toToken("background-color", cs.backgroundColor, index, untokened, el);
  if (bg !== "transparent") add("background-color", bg);
  for (const side of ["top", "right", "bottom", "left"]) {
    const width = cs.getPropertyValue(`border-${side}-width`);
    if (ghostEdge.has(side)) {
      out.push(`border-${side}: 1px solid transparent`);
    } else if (width !== "0px" && cs.getPropertyValue(`border-${side}-style`) !== "none") {
      out.push(`border-${side}: ${width} solid ${toToken("border-color", cs.getPropertyValue(`border-${side}-color`), index, untokened, el, `border-${side}-color`)}`);
    }
  }
  if (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) {
    out.push(`outline: ${cs.outlineWidth} solid ${toToken("border-color", cs.outlineColor, index, untokened, el, "outline-color")}`);
    add("outline-offset", toToken("padding", cs.outlineOffset, index, untokened));
  }
  add("border-radius", toToken("border-radius", cs.borderTopLeftRadius, index, untokened, el));
  if (cs.opacity !== "1") out.push(`opacity: ${cs.opacity}`);
  if (cs.boxShadow !== "none") untokened.add(`box-shadow: ${cs.boxShadow} (shadows are not Paper tokens)`);
  if (leaf) {
    out.push(`color: ${toToken("color", cs.color, index, untokened, el)}`);
    out.push(`font-family: ${cs.fontFamily.split(",")[0]}`);
    add("font-size", toToken("font-size", cs.fontSize, index, untokened, el));
    add("font-weight", toToken("font-weight", cs.fontWeight, index, untokened, el));
    add("line-height", toToken("line-height", cs.lineHeight, index, untokened, el));
    add("letter-spacing", toToken("letter-spacing", cs.letterSpacing, index, untokened, el));
    if (cs.textTransform !== "none") out.push(`text-transform: ${cs.textTransform}`);
    const lines = rect.height / (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4);
    if (lines < 1.5) out.push("white-space: nowrap");
  }
  return out.join("; ");
}

function serialize(el: Element, index: ReturnType<typeof tokenIndex>, untokened: Set<string>): string {
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden") return "";
  const rect = layoutSize(el);
  if (rect.width === 0 && rect.height === 0) return "";
  const layer = el.getAttribute("data-paper-board") ?? el.getAttribute("aria-label") ?? el.tagName.toLowerCase();
  if (el instanceof SVGSVGElement) {
    const color = toToken("color", cs.color, index, untokened, el);
    const svg = el.outerHTML.replace(/currentColor/g, color);
    return `<div layer-name="icon" style="display: flex; width: ${Math.round(rect.width)}px; height: ${Math.round(rect.height)}px; flex-shrink: 0">${svg}</div>`;
  }
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const text = el.value || el.placeholder;
    const span = text ? `<span style="${styleOf(el, index, untokened, true).replace(/width: \d+px; /, "")}">${esc(text)}</span>` : "";
    return `<div layer-name="${esc(layer)}" style="${styleOf(el, index, untokened, false)}">${span}</div>`;
  }
  const children = Array.from(el.childNodes);
  const hasElements = children.some((n) => n.nodeType === Node.ELEMENT_NODE);
  const text = children.filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent ?? "").join("").trim();
  if (!hasElements && text) return `<span layer-name="${esc(layer)}" style="${styleOf(el, index, untokened, true)}">${esc(text)}</span>`;
  const inner = children
    .map((n) => {
      if (n.nodeType === Node.ELEMENT_NODE) return serialize(n as Element, index, untokened);
      const t = (n.textContent ?? "").trim();
      return t ? `<span style="${styleOf(el, index, untokened, true).replace(/width: \d+px; /, "")}">${esc(t)}</span>` : "";
    })
    .join("");
  return `<div layer-name="${esc(layer)}" style="${styleOf(el, index, untokened, false)}">${inner}</div>`;
}

/** Every board on the page, or only `names`, as Paper-ready HTML. */
export function extractBoards(tokens: SnapshotToken[], names?: string[]): ExtractedBoard[] {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-paper-board]"));
  return nodes
    .filter((node) => !names || names.includes(node.dataset.paperBoard ?? ""))
    .map((node) => {
      const theme = node.dataset.paperTheme ?? "light";
      const index = tokenIndex(tokens, theme);
      const untokened = new Set<string>();
      const restore = [...Array.from(node.querySelectorAll<HTMLElement>("[data-paper-force]")), ...(node.dataset.paperForce ? [node] : [])].map((el) =>
        applyForced(el.firstElementChild ?? el, el.dataset.paperForce ?? "hover"),
      );
      const rect = layoutSize(node);
      const html = serialize(node, index, untokened);
      restore.forEach((undo) => undo());
      return { name: node.dataset.paperBoard ?? "", theme, width: Math.round(rect.width), height: Math.round(rect.height), html, untokened: [...untokened] };
    });
}
