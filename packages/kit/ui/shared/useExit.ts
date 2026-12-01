"use client";

import { useEffect, useState } from "react";

function toMs(value: string) {
  const text = value.trim();
  const number = parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : number * 1000;
}

/**
 * Keeps content on screen for its exit. While `present` is true it renders as usual. When it turns
 * false, `rendered` stays true and `exiting` turns on (put the shared motion `.exit` class on the
 * element) until the exit timing (--motion-exit-duration on :root) has passed; then
 * `rendered` turns false and the content can unmount. Under reduced motion the exit token is 0, so
 * the content goes on the next tick. Turning `present` back on during an exit cancels it.
 */
export function useExit(present: boolean) {
  const [rendered, setRendered] = useState(present);
  const [was, setWas] = useState(present);
  if (was !== present) {
    setWas(present);
    if (present) setRendered(true);
  }
  const exiting = rendered && !present;

  useEffect(() => {
    if (!exiting) return;
    const root = typeof document !== "undefined" ? document.documentElement : null;
    const ms = root && typeof getComputedStyle === "function" ? toMs(getComputedStyle(root).getPropertyValue("--motion-exit-duration")) : 0;
    const timer = window.setTimeout(() => setRendered(false), ms);
    return () => window.clearTimeout(timer);
  }, [exiting]);

  return { rendered, exiting };
}
