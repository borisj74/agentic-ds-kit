// Turns the kit's tokens.css into the token list the Paper design system file mirrors,
// and diffs two token lists. No Paper calls here, so it runs in CI and in tests.
//
// Rules (design-files.json, `tokens`):
// - Semantic tokens only: primitive ramps (`--color-*`) and anything Paper has no type for stay out.
// - Light values from `:root`. Paper has no modes, so a token whose dark value differs gets a
//   second token named `--dark-<name>`.
// - A value that is just `var(--other)` stays an alias when `--other` is synced too; anything else
//   is resolved to a plain value (`color-mix()` to hex, font stacks to their first family).
// - Colour themes (`[data-color]`) and media-query overrides are not synced.

const COLOR_RE = /^(#|rgb|hsl|oklch|oklab|color-mix|transparent$|currentcolor$)/i;

/** The custom properties declared in the first rule block whose selector starts with `selector`. */
export function readBlock(css, selector) {
  const start = css.indexOf(selector);
  if (start < 0) return {};
  const open = css.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (; end < css.length; end += 1) {
    if (css[end] === "{") depth += 1;
    else if (css[end] === "}") {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  const body = css.slice(open + 1, end).replace(/\/\*[\s\S]*?\*\//g, "");
  const out = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[match[1]] = match[2].trim().replace(/\s+/g, " ");
  return out;
}

/** Light (`:root`) and dark (`:root` plus `[data-theme="dark"]`) declarations. */
export function readThemes(css) {
  const light = readBlock(css, ":root {");
  const darkOnly = readBlock(css, ':root[data-theme="dark"]');
  return { light, dark: { ...light, ...darkOnly }, darkOnly };
}

/** Replaces every `var(--x, fallback)` with its value in `map`, recursively. */
export function resolve(map, value, depth = 0) {
  if (depth > 32) throw new Error(`Token alias loop near ${value}`);
  let out = "";
  let i = 0;
  while (i < value.length) {
    const at = value.indexOf("var(", i);
    if (at < 0) {
      out += value.slice(i);
      break;
    }
    out += value.slice(i, at);
    let level = 0;
    let j = at + 3;
    for (; j < value.length; j += 1) {
      if (value[j] === "(") level += 1;
      else if (value[j] === ")") {
        level -= 1;
        if (level === 0) break;
      }
    }
    const inner = value.slice(at + 4, j);
    const comma = inner.indexOf(",");
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? undefined : inner.slice(comma + 1).trim();
    if (map[name] != null) out += resolve(map, map[name], depth + 1);
    else if (fallback != null) out += resolve(map, fallback, depth + 1);
    else out += `var(${name})`;
    i = j + 1;
  }
  return out;
}

function hexToRgba(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  const n = (k) => parseInt(h.slice(k, k + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}

/** Parses `#hex`, `rgb()` / `rgba()` (comma or space syntax) and `transparent` into [r, g, b, a]. */
export function parseColor(value) {
  const v = value.trim().toLowerCase();
  if (v === "transparent") return [0, 0, 0, 0];
  if (v.startsWith("#")) return hexToRgba(v);
  const m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    const alpha = parts[3] == null ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    return [parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2]), alpha];
  }
  if (v.startsWith("color-mix(")) return parseColor(mixToColor(v));
  return null;
}

function splitTop(text) {
  const parts = [];
  let level = 0;
  let last = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "(") level += 1;
    else if (text[i] === ")") level -= 1;
    else if (text[i] === "," && level === 0) {
      parts.push(text.slice(last, i).trim());
      last = i + 1;
    }
  }
  parts.push(text.slice(last).trim());
  return parts;
}

/** `color-mix(in srgb, A p%, B [q%])` with plain colours inside, as a hex (or rgba) string. */
export function mixToColor(value) {
  const inner = value.trim().replace(/^color-mix\(/i, "").replace(/\)$/, "");
  const [space, first, second] = splitTop(inner);
  if (!/srgb/i.test(space)) throw new Error(`Only srgb color-mix is supported: ${value}`);
  const read = (part) => {
    const m = part.match(/^(.*?)(?:\s+([\d.]+)%)?$/);
    return { color: parseColor(m[1].trim()), pct: m[2] == null ? null : parseFloat(m[2]) / 100 };
  };
  const a = read(first);
  const b = read(second);
  if (!a.color || !b.color) throw new Error(`Unreadable color-mix: ${value}`);
  const pa = a.pct ?? (b.pct == null ? 0.5 : 1 - b.pct);
  const pb = b.pct ?? 1 - pa;
  const sum = pa + pb;
  const wa = pa / sum;
  const wb = pb / sum;
  // Premultiplied alpha, as CSS Color 5 specifies.
  const alpha = a.color[3] * wa + b.color[3] * wb;
  const channel = (k) => (alpha === 0 ? 0 : (a.color[k] * a.color[3] * wa + b.color[k] * b.color[3] * wb) / alpha);
  return formatColor([channel(0), channel(1), channel(2), alpha * Math.min(1, sum)]);
}

export function formatColor([r, g, b, a]) {
  const hex = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0").toUpperCase();
  if (a >= 0.999) return `#${hex(r)}${hex(g)}${hex(b)}`;
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)} / ${Math.round(a * 1000) / 10}%)`;
}

/** The Paper token type for a semantic token, or null when Paper has none. */
export function paperType(name, resolved) {
  if (name.startsWith("--color-")) return null; // primitive ramps
  if (/^--(type-size|text-size)-/.test(name)) return "fontSize";
  if (/^--type-line-/.test(name)) return "lineHeight";
  if (/^--(type-weight|font-weight)-/.test(name)) return "fontWeight";
  if (/^--type-tracking-/.test(name)) return "letterSpacing";
  if (/^--(font|type-family)-/.test(name)) return "fontFamily";
  if (/^--radius-/.test(name)) return "radius";
  if (/^--(space|control-height|grid-gutter|grid-margin|layout-gutter|layout-margin)-/.test(name)) return "spacing";
  if (/^--(grid-width|layout-container)-/.test(name)) return "container";
  if (/^--layout-(sidebar|sidebar-compact|rail|rail-lg|drawer-[\w]+|metrics-min|auto-min)$/.test(name)) return "container";
  if (/^--icon-size-/.test(name)) return "spacing";
  if (/^--opacity-/.test(name)) return "opacity";
  if (/^--grid-breakpoint-/.test(name)) return "breakpoint";
  if (COLOR_RE.test(resolved.trim())) return "color";
  return null;
}

/** A resolved value in the form Paper stores it. */
/**
 * Evaluates a `calc()` made only of px numbers, +, -, *, / and parentheses (after var()
 * resolution), e.g. `calc((1px * 2) + (8px * 4) + 16px)` → `50px`. Anything else returns null.
 */
export function evalPxCalc(text) {
  const m = text.trim().match(/^calc\((.*)\)$/);
  if (!m) return null;
  const src = m[1];
  if (!/^[\d.\spx+\-*/()]+$/.test(src)) return null;
  const tokens = src.match(/\d*\.?\d+(px)?|[+\-*/()]/g) ?? [];
  let i = 0;
  // Each value carries whether it has a px unit, so 1px * 2 stays px and px * px is rejected.
  const atom = () => {
    const t = tokens[i++];
    if (t === "(") {
      const v = sum();
      if (tokens[i++] !== ")") throw new Error("calc: missing )");
      return v;
    }
    if (t === "-") {
      const v = atom();
      return { n: -v.n, px: v.px };
    }
    if (t == null || !/^\d*\.?\d+(px)?$/.test(t)) throw new Error(`calc: unexpected ${t}`);
    return { n: parseFloat(t), px: t.endsWith("px") };
  };
  const product = () => {
    let v = atom();
    while (tokens[i] === "*" || tokens[i] === "/") {
      const op = tokens[i++];
      const r = atom();
      if (op === "*") {
        if (v.px && r.px) throw new Error("calc: px * px");
        v = { n: v.n * r.n, px: v.px || r.px };
      } else {
        if (r.px) throw new Error("calc: divide by px");
        v = { n: v.n / r.n, px: v.px };
      }
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (tokens[i] === "+" || tokens[i] === "-") {
      const op = tokens[i++];
      const r = product();
      if (v.px !== r.px) throw new Error("calc: mixed units");
      v = { n: op === "+" ? v.n + r.n : v.n - r.n, px: v.px };
    }
    return v;
  };
  try {
    const v = sum();
    if (i !== tokens.length || !v.px) return null;
    return `${Math.round(v.n * 100) / 100}px`;
  } catch {
    return null;
  }
}

export function paperValue(type, resolved) {
  let v = resolved.trim();
  if (v.startsWith("calc(") && type !== "color") v = evalPxCalc(v) ?? v;
  if (type === "color") {
    const rgba = parseColor(v);
    if (!rgba) throw new Error(`Unreadable colour ${v}`);
    return formatColor(rgba);
  }
  if (type === "fontFamily") return splitTop(v)[0];
  if (type === "fontWeight") return Number(v);
  // Paper stores sizes in px.
  if (["spacing", "radius", "container", "breakpoint", "fontSize", "lineHeight"].includes(type)) {
    const rem = v.match(/^(-?[\d.]+)rem$/);
    if (rem) return `${Math.round(parseFloat(rem[1]) * 16 * 100) / 100}px`;
  }
  return v;
}

function isPlainValue(type, value) {
  if (/var\(|calc\(|clamp\(|min\(|max\(/.test(String(value))) return false;
  if (type === "fontWeight") return Number.isFinite(value);
  if (type === "color") return parseColor(String(value)) != null;
  if (["fontSize", "lineHeight", "radius", "spacing", "breakpoint", "container"].includes(type)) return /^-?[\d.]+(px|%)?$/.test(String(value));
  if (type === "letterSpacing") return /^-?[\d.]+(em|px)?$/.test(String(value)) || value === "normal";
  return true;
}

/**
 * The tokens the Paper design system file should hold, in create order (colours first, then
 * the rest by type), plus the ones left out and why.
 */
export function expectedTokens(css) {
  const { light, dark } = readThemes(css);
  const tokens = [];
  const excluded = [];
  const synced = new Set();

  const build = (name, map) => {
    const raw = map[name];
    let resolved;
    try {
      resolved = resolve(map, raw);
    } catch (error) {
      return { error: String(error.message) };
    }
    const type = paperType(name, resolved);
    if (!type) return { error: "no Paper token type" };
    let value;
    try {
      value = paperValue(type, resolved);
    } catch (error) {
      return { error: String(error.message) };
    }
    if (!isPlainValue(type, value)) return { error: `value Paper cannot hold: ${resolved}` };
    return { type, value, raw };
  };

  for (const name of Object.keys(light)) {
    const built = build(name, light);
    if (built.error) {
      if (!name.startsWith("--color-")) excluded.push({ name, reason: built.error });
      continue;
    }
    synced.add(name);
    tokens.push({ name, type: built.type, value: built.value, raw: built.raw });
  }

  for (const name of Object.keys(dark)) {
    if (!synced.has(name)) continue;
    const built = build(name, dark);
    if (built.error) continue;
    const lightToken = tokens.find((t) => t.name === name);
    if (sameValue(built.type, built.value, lightToken.value)) continue;
    tokens.push({ name: `--dark-${name.slice(2)}`, type: built.type, value: built.value, raw: dark[name] });
  }

  // Keep a plain `var(--other)` as an alias when the target is synced in the same scope.
  const names = new Set(tokens.map((t) => t.name));
  for (const token of tokens) {
    const m = String(token.raw).match(/^var\((--[\w-]+)\)$/);
    if (!m) continue;
    const isDark = token.name.startsWith("--dark-");
    const target = isDark && names.has(`--dark-${m[1].slice(2)}`) ? `--dark-${m[1].slice(2)}` : m[1];
    if (names.has(target) && target !== token.name) token.alias = target;
  }

  const order = ["color", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "spacing", "radius", "container", "opacity", "breakpoint"];
  tokens.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  // An alias must be created after its target.
  const placed = [];
  const done = new Set();
  const pending = [...tokens];
  while (pending.length) {
    const before = pending.length;
    for (let i = 0; i < pending.length; i += 1) {
      const t = pending[i];
      if (!t.alias || done.has(t.alias)) {
        placed.push(t);
        done.add(t.name);
        pending.splice(i, 1);
        i -= 1;
      }
    }
    if (pending.length === before) {
      for (const t of pending) delete t.alias;
    }
  }
  return {
    tokens: placed.map(({ name, type, value, alias }) => ({ name, type, value, ...(alias ? { alias } : {}) })),
    excluded,
  };
}

/** The value written to Paper: `var(--alias)` when there is one. */
export function writeValue(token) {
  return token.alias ? `var(${token.alias})` : token.value;
}

function num(value) {
  return parseFloat(String(value));
}

/** Equal for Paper's purposes: colours within 1/255 per channel, numbers by value, the rest by text. */
export function sameValue(type, a, b) {
  if (a == null || b == null) return a === b;
  if (type === "color") {
    const x = parseColor(String(a));
    const y = parseColor(String(b));
    if (!x || !y) return String(a).toLowerCase() === String(b).toLowerCase();
    return x.slice(0, 3).every((c, i) => Math.abs(c - y[i]) <= 1) && Math.abs(x[3] - y[3]) < 0.01;
  }
  if (type === "fontFamily") return String(a).replace(/["']/g, "").trim().toLowerCase() === String(b).replace(/["']/g, "").trim().toLowerCase();
  if (type === "fontWeight") return num(a) === num(b);
  // Paper stores opacity as a percent (0.08 → "8%").
  if (type === "opacity") {
    const ratio = (v) => (String(v).trim().endsWith("%") ? num(v) / 100 : num(v));
    return Math.abs(ratio(a) - ratio(b)) < 0.0005;
  }
  const sa = String(a).trim();
  const sb = String(b).trim();
  if (sa === sb) return true;
  // Paper stores a unitless 0 as "0px".
  if (num(sa) === 0 && num(sb) === 0) return true;
  const unit = (s) => s.replace(/^-?[\d.]+/, "");
  return unit(sa) === unit(sb) && num(sa) === num(sb);
}

/** Resolves aliases inside a Paper token list (as get_tokens returns it) to plain values. */
export function resolvePaper(list) {
  const map = Object.fromEntries(list.map((t) => [t.name, String(t.value)]));
  return list.map((t) => ({ ...t, resolved: resolve(map, String(t.value)) }));
}

/**
 * Diffs the expected tokens against what Paper holds. Both sides are compared by resolved value,
 * so an alias and the plain value it stands for count as equal.
 * Returns { missing, extra, different, typeMismatch }.
 */
export function diffTokens(expected, actual) {
  const actualResolved = new Map(resolvePaper(actual).map((t) => [t.name, t]));
  const expectedMap = Object.fromEntries(expected.map((t) => [t.name, String(writeValue(t))]));
  const missing = [];
  const different = [];
  const typeMismatch = [];
  for (const token of expected) {
    const found = actualResolved.get(token.name);
    if (!found) {
      missing.push(token);
      continue;
    }
    const want = resolve(expectedMap, String(writeValue(token)));
    if (!sameValue(token.type, want, found.resolved)) different.push({ name: token.name, type: token.type, repo: want, paper: found.resolved });
    else if (found.type && found.type !== token.type) typeMismatch.push({ name: token.name, repo: token.type, paper: found.type });
  }
  const names = new Set(expected.map((t) => t.name));
  const extra = actual.filter((t) => !names.has(t.name));
  return { missing, extra, different, typeMismatch };
}

/** Readable lines for a diff. Empty array means no drift. */
export function formatDiff(diff, { knownGaps = [] } = {}) {
  const lines = [];
  const known = new Set(knownGaps.map((g) => g.token));
  for (const d of diff.different) {
    if (known.has(d.name)) continue;
    lines.push(`  ≠ ${d.name}: repo ${d.repo} · paper ${d.paper}`);
  }
  for (const t of diff.missing) lines.push(`  − ${t.name}: missing in Paper (repo ${writeValue(t)})`);
  for (const t of diff.extra) lines.push(`  + ${t.name}: in Paper only (${t.value})`);
  for (const t of diff.typeMismatch) lines.push(`  ~ ${t.name}: type repo ${t.repo} · paper ${t.paper}`);
  return lines;
}

/**
 * The Type specimen board: one text node per `--type-size-*` token, named like the token without
 * the dashes (`type-size-body`). Each node applies the full type style from tokens, picked in
 * this order for each property:
 *   1. the token for that size (`--type-line-body-md` for `--type-size-body-md`),
 *   2. the token for the size it aliases (`--type-size-body` is `var(--type-size-body-md)`),
 *      then the size family without its step (`overline-xs` → `overline`),
 *   3. the role token: heading sizes (heading, display, title) use the heading weight and
 *      tracking; code and overline use the code family and weight; the rest use body.
 * A property with no token on any step is listed in `missing` and left unset on the node.
 * `expect` holds the resolved values the node's computed styles must show.
 */
export function typeSpecimen(css) {
  const { light } = readThemes(css);
  const value = (name) => (light[name] == null ? undefined : resolve(light, light[name]));
  const has = (name) => light[name] != null;
  const entries = [];
  for (const name of Object.keys(light)) {
    const m = name.match(/^--type-size-(.+)$/);
    if (!m) continue;
    const key = m[1];
    const alias = String(light[name]).match(/^var\(--type-size-([\w-]+)\)$/)?.[1];
    // `overline-xs` also tries `overline`: some style tokens are set once per family of sizes.
    const base = key.replace(/-(2xs|xs|sm|md|lg|xl|2xl|\d)$/, "");
    const keys = [...new Set([key, alias, base].filter(Boolean))];
    const role = /^(heading|display|title)/.test(key) ? "heading" : /^(code|overline)/.test(key) ? "code" : "body";
    const first = (prefix, roleToken) => {
      for (const k of keys) if (has(`${prefix}${k}`)) return `${prefix}${k}`;
      return roleToken && has(roleToken) ? roleToken : undefined;
    };
    const tokens = {
      fontFamily: first("--type-family-", role === "heading" ? "--type-family-heading" : role === "code" ? "--type-family-code" : "--type-family-body"),
      fontSize: name,
      fontWeight: first("--type-weight-", role === "heading" ? "--type-weight-heading" : role === "code" ? "--type-weight-code" : "--type-weight-body"),
      lineHeight: first("--type-line-", undefined),
      letterSpacing: first("--type-tracking-", role === "heading" ? "--type-tracking-heading" : undefined),
    };
    const missing = Object.entries(tokens).filter(([, t]) => !t).map(([prop]) => prop);
    const expect = {};
    for (const [prop, token] of Object.entries(tokens)) {
      if (!token) continue;
      const v = value(token);
      expect[prop] = prop === "letterSpacing" ? v : paperValue(STYLE_TYPES_FOR_VALUE[prop], v);
    }
    entries.push({ node: name.slice(2), tokens, missing, expect });
  }
  return entries;
}

const STYLE_TYPES_FOR_VALUE = { fontFamily: "fontFamily", fontSize: "fontSize", fontWeight: "fontWeight", lineHeight: "lineHeight" };

const STYLE_TYPES = { fontSize: "fontSize", lineHeight: "lineHeight", fontWeight: "fontWeight", letterSpacing: "letterSpacing", fontFamily: "fontFamily" };

/**
 * Compares one specimen entry with a node's computed styles. Paper reports token-bound styles as
 * `var(--name)`, so `paperTokens` (Paper's own token list) resolves them, and the bound token
 * name must be the one the repo style uses. Returns mismatch lines.
 */
export function diffSpecimenNode(entry, styles, paperTokens = []) {
  const map = Object.fromEntries(paperTokens.map((t) => [t.name, String(t.value)]));
  const lines = [];
  for (const [prop, want] of Object.entries(entry.expect)) {
    const kebab = prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const raw = styles?.[prop] ?? styles?.[kebab];
    if (raw == null) {
      lines.push(`  − ${entry.node} ${prop}: not set (repo ${entry.tokens?.[prop] ?? want} = ${want})`);
      continue;
    }
    const bound = String(raw).match(/^var\((--[\w-]+)\)$/)?.[1];
    const wantToken = entry.tokens?.[prop];
    if (wantToken && bound !== wantToken) {
      lines.push(`  ≠ ${entry.node} ${prop}: bound to ${bound ?? `literal ${raw}`}, repo style uses ${wantToken}`);
    }
    let got = resolve(map, String(raw));
    if (prop === "fontFamily") got = splitTop(got)[0];
    if (prop === "letterSpacing" && /px$/.test(got) && /em$/.test(String(want))) {
      const size = parseFloat(String(entry.expect.fontSize));
      got = `${Math.round((parseFloat(got) / size) * 1000) / 1000}em`;
    }
    if (!sameValue(STYLE_TYPES[prop], want, got)) lines.push(`  ≠ ${entry.node} ${prop}: repo ${want} · paper ${got}`);
  }
  for (const prop of entry.missing ?? []) {
    const kebab = prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const raw = styles?.[prop] ?? styles?.[kebab];
    if (raw != null && raw !== "normal" && !/^0(px|em)?$/.test(String(raw))) {
      lines.push(`  ≠ ${entry.node} ${prop}: set to ${raw}, but the repo has no token for it`);
    }
  }
  return lines;
}
