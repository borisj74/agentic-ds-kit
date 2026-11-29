"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Fired after pick() pushes a new URL; popstate covers back and forward. */
const CHANGE = "nistha:preview-state";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** ?state=<id>; older pattern links used ?view=<id>. */
function readState() {
  const query = new URLSearchParams(window.location.search);
  return query.get("state") ?? query.get("view");
}

/**
 * The preview state a docs page shows, kept in the URL as ?state=<id> so a link opens that state
 * and back / forward step through the states picked. The first id is the default and has no
 * query. `initial` is the server's read of the URL, so the first render matches it.
 */
export function usePreviewState(ids: readonly string[], initial?: string | null) {
  const fromUrl = useSyncExternalStore(subscribe, readState, () => initial ?? null);
  const state = fromUrl && ids.includes(fromUrl) ? fromUrl : ids[0];

  const pick = useCallback(
    (id: string) => {
      if (id === state || !ids.includes(id)) return;
      const query = new URLSearchParams(window.location.search);
      query.delete("view");
      if (id === ids[0]) query.delete("state");
      else query.set("state", id);
      const search = query.toString();
      window.history.pushState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`);
      window.dispatchEvent(new Event(CHANGE));
    },
    [ids, state],
  );

  return [state, pick] as const;
}
