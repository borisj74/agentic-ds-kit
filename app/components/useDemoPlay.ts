"use client";

import { useEffect, useState } from "react";

/**
 * Plays a docs demo through its frames, one every `stepMs`, so live motion (rows arriving, steps
 * finishing) shows in the preview. `replay` starts over; `run` changes on each replay, so use it as
 * the component's `key` and the replay mounts fresh. Under reduced motion the last frame shows at once.
 */
export function useDemoPlay<T>(frames: readonly T[], stepMs: number): { frame: T; run: number; replay: () => void } {
  const [run, setRun] = useState(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const last = frames.length - 1;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(() => setIndex(last), 0);
      return () => window.clearTimeout(id);
    }
    let at = 0;
    const id = window.setInterval(() => {
      at += 1;
      setIndex(at);
      if (at >= last) window.clearInterval(id);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [run, frames.length, stepMs]);

  return {
    frame: frames[Math.min(index, frames.length - 1)],
    run,
    replay: () => {
      setIndex(0);
      setRun((n) => n + 1);
    },
  };
}
