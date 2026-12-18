"use client";

import { useEffect, useState } from "react";

/**
 * A step counter for the landing page's live parts: 0, 1, … count - 1, then 0 again, one step every
 * `ms`. It holds at `rest` when the reader asks for reduced motion, and waits while the tab is hidden.
 */
export function useLoopStep(count: number, ms: number, rest = 0): number {
  const [step, setStep] = useState(rest);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setStep((current) => (current + 1) % count);
    }, ms);
    return () => window.clearInterval(id);
  }, [count, ms]);
  return step;
}
