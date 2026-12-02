"use client";

import { useSyncExternalStore } from "react";
import { SITE_NAV_GROUP_LABELS } from "@/lib/playground-nav";

const STORAGE_KEY = "nistha-docs-nav-open";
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
