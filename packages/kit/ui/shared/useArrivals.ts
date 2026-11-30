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
 * Props for a row: `data-arrived` and its place, so rows that arrive together come in one after
 * another (the CSS delays each by --arrival-index steps of --motion-duration-100).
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

/** How long `count` rows arriving together take to finish opening, from the tokens on `el`. */
export function arrivalSpan(el: Element, count: number) {
  const tokens = getComputedStyle(el);
  const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
  const step = toMs(tokens.getPropertyValue("--motion-duration-100"));
  return duration + step * Math.max(0, count - 1) + step;
}

/**
 * Rows that arrive open their height from 0 over the enter tokens, so the rows around them glide
 * instead of jumping; the CSS then fades and lifts the row's content a beat later. Rows that arrive
 * together open one after another, --motion-duration-100 apart. Reduced motion: no glide.
 */
export function useArrivalGlide(rootRef: RefObject<HTMLElement | null>, arrived: ReadonlyMap<string, number>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || arrived.size === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const tokens = getComputedStyle(root);
    const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
    const step = toMs(tokens.getPropertyValue("--motion-duration-100"));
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
