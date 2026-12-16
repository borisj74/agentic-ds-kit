"use client";

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

/**
 * Ids that showed up since the previous change of `ids`, each with its place among them (0, 1, 2…
 * in `ids` order). Nothing counts as new on the first render, so a page loads still and only rows
 * that arrive later get `data-arrived` (enter plus one highlight).
 */
export function useArrivals(ids: readonly string[]): ReadonlyMap<string, number> {
  const key = ids.join("\u0000");
  const [frame, setFrame] = useState(() => ({ key, seen: new Set(ids), fresh: new Map<string, number>() as ReadonlyMap<string, number> }));
  if (frame.key !== key) {
    const fresh = new Map(ids.filter((id) => !frame.seen.has(id)).map((id, index) => [id, index] as const));
    setFrame({ key, seen: new Set([...frame.seen, ...ids]), fresh });
  }
  return frame.fresh;
}

/**
 * Ids whose status changed in the latest change of `entries` ([id, status] pairs). Nothing counts on
 * the first render, and a row that just arrived has no change yet, so a page loads still. A status
 * mark that remounts on the change (inside BlurCrossfade) can then play its draw once
 * (motion .strokeDraw). The set resets on the next change, so a row that only moves never replays.
 */
export function useStatusChanges(entries: readonly (readonly [string, string])[]): ReadonlySet<string> {
  const key = entries.map(([id, status]) => `${id}\u0001${status}`).join("\u0000");
  const [frame, setFrame] = useState(() => ({ key, last: new Map(entries), changed: new Set<string>() as ReadonlySet<string> }));
  if (frame.key !== key) {
    const changed = new Set(entries.filter(([id, status]) => frame.last.has(id) && frame.last.get(id) !== status).map(([id]) => id));
    setFrame({ key, last: new Map([...frame.last, ...entries]), changed });
  }
  return frame.changed;
}

/**
 * Props for a row: `data-arrived` and its place, so rows that arrive together come in one after
 * another (the CSS delays each by --arrival-index steps of --motion-duration-200).
 */
export function arrivalProps(arrived: ReadonlyMap<string, number>, id: string) {
  const index = arrived.get(id);
  if (index === undefined) return {};
  return { "data-arrived": true, style: { "--arrival-index": index } as CSSProperties };
}

function toMs(value: string) {
  const text = value.trim();
  const number = parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : number * 1000;
}

/** A CSS cubic-bezier(x1, y1, x2, y2) as a function of progress 0–1; anything else is linear. */
function bezier(easing: string): (t: number) => number {
  const match = easing.match(/cubic-bezier\(([^)]+)\)/);
  const points = match?.[1].split(",").map(Number);
  if (!points || points.length !== 4 || points.some((n) => !Number.isFinite(n))) return (t) => t;
  const [x1, y1, x2, y2] = points;
  const curve = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (t) => {
    if (t <= 0 || t >= 1) return Math.min(1, Math.max(0, t));
    let low = 0;
    let high = 1;
    let s = t;
    for (let i = 0; i < 20; i += 1) {
      s = (low + high) / 2;
      if (curve(x1, x2, s) < t) low = s;
      else high = s;
    }
    return curve(y1, y2, s);
  };
}

const glides = new WeakMap<Element, number>();

/**
 * Scrolls `el` to its foot over the enter tokens (duration and easing) instead of the browser's
 * own smooth scroll, aiming at the foot as it is on each frame so growing content is followed.
 * A new call takes over from one still running.
 */
export function glideToFoot(el: HTMLElement) {
  const tokens = getComputedStyle(el);
  const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
  const ease = bezier(tokens.getPropertyValue("--motion-enter-easing"));
  const previous = glides.get(el);
  if (previous !== undefined) cancelAnimationFrame(previous);
  const from = el.scrollTop;
  if (!duration || typeof requestAnimationFrame !== "function") {
    el.scrollTop = el.scrollHeight;
    return;
  }
  const start = performance.now();
  const frame = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const foot = el.scrollHeight - el.clientHeight;
    el.scrollTop = from + (foot - from) * ease(progress);
    if (progress < 1) glides.set(el, requestAnimationFrame(frame));
    else glides.delete(el);
  };
  glides.set(el, requestAnimationFrame(frame));
}

/** How long `count` rows arriving together take to finish opening, from the tokens on `el`. */
export function arrivalSpan(el: Element, count: number) {
  const tokens = getComputedStyle(el);
  const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
  const step = toMs(tokens.getPropertyValue("--motion-duration-200"));
  return duration + step * Math.max(0, count - 1) + step;
}

/**
 * Rows that arrive open their height from 0 over the enter tokens, so the rows around them glide
 * instead of jumping; the CSS then fades and lifts the row's content a beat later. Rows that arrive
 * together open one after another, --motion-duration-200 (180ms) apart. Reduced motion: no glide.
 */
export function useArrivalGlide(rootRef: RefObject<HTMLElement | null>, arrived: ReadonlyMap<string, number>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || arrived.size === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const tokens = getComputedStyle(root);
    const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
    const step = toMs(tokens.getPropertyValue("--motion-duration-200"));
    const easing = tokens.getPropertyValue("--motion-enter-easing").trim() || "ease-out";
    if (!duration || typeof root.animate !== "function") return;
    const animations: Animation[] = [];
    root.querySelectorAll<HTMLElement>("[data-arrived]").forEach((row) => {
      const index = Number(row.style.getPropertyValue("--arrival-index")) || 0;
      const box = getComputedStyle(row);
      const open = { height: box.height, paddingTop: box.paddingTop, paddingBottom: box.paddingBottom };
      const closed = { height: "0px", paddingTop: "0px", paddingBottom: "0px" };
      row.style.overflow = "clip";
      const animation = row.animate([closed, open], { duration, easing, delay: index * step, fill: "backwards" });
      animation.onfinish = animation.oncancel = () => {
        row.style.overflow = "";
      };
      animations.push(animation);
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [rootRef, arrived]);
}
