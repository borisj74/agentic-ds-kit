"use client";

import { useState, type CSSProperties } from "react";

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
