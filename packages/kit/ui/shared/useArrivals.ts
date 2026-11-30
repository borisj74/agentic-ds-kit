"use client";

import { useState } from "react";

/**
 * Ids that showed up since the previous change of `ids`. Nothing counts as new on the first render,
 * so a page loads still and only rows that arrive later get `data-arrived` (enter plus one highlight).
 */
export function useArrivals(ids: readonly string[]): ReadonlySet<string> {
  const key = ids.join("\u0000");
  const [frame, setFrame] = useState(() => ({ key, seen: new Set(ids), fresh: new Set<string>() as ReadonlySet<string> }));
  if (frame.key !== key) {
    const fresh = new Set(ids.filter((id) => !frame.seen.has(id)));
    setFrame({ key, seen: new Set([...frame.seen, ...ids]), fresh });
  }
  return frame.fresh;
}
