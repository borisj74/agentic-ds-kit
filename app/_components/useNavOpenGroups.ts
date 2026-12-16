"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { NAV_OPEN_STORAGE_KEY, NAV_OPEN_STYLE_ID, SITE_NAV_GROUP_LABELS } from "@/lib/playground-nav";

const STORAGE_KEY = NAV_OPEN_STORAGE_KEY;
const CHANGE_EVENT = "playground-nav-open-change";
const ALL_OPEN: string[] = [...SITE_NAV_GROUP_LABELS];

let cachedRaw: string | null | undefined;
let cachedValue: string[] = ALL_OPEN;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** The open groups for this browser session. Nothing stored (or unreadable) means all open. */
function readOpen(): string[] {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw === null ? null : JSON.parse(raw);
    cachedValue = Array.isArray(parsed) ? ALL_OPEN.filter((label) => parsed.includes(label)) : ALL_OPEN;
  } catch {
    cachedValue = ALL_OPEN;
  }
  return cachedValue;
}

const readServer = () => ALL_OPEN;

/**
 * Which docs nav groups are open. Each group opens and closes on its own; all start open, and the
 * choice is kept in sessionStorage for the browser session (the sidebar and the mobile drawer share it).
 */
export function useNavOpenGroups(): { openGroups: string[]; setOpenGroups: (next: string[]) => void } {
  const openGroups = useSyncExternalStore(subscribe, readOpen, readServer);

  // The head script collapsed the stored closed groups before paint. Once React renders the same
  // set (the client snapshot, right after hydration), drop that style before the next paint.
  useLayoutEffect(() => {
    if (openGroups === readOpen()) document.getElementById(NAV_OPEN_STYLE_ID)?.remove();
  }, [openGroups]);

  function setOpenGroups(next: string[]) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can fail (private mode, quota); the choice then lasts until the page reloads.
      cachedRaw = JSON.stringify(next);
      cachedValue = ALL_OPEN.filter((label) => next.includes(label));
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return { openGroups, setOpenGroups };
}
