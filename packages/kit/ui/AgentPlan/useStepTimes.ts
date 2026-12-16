"use client";

import { useEffect, useState } from "react";

interface Clock {
  /** The step being timed now and when it started (performance.now()). */
  live: { id: string; start: number } | null;
  /** Steps that finished while this plan was on screen, in milliseconds. */
  done: Record<string, number>;
  now: number;
}

const START: Clock = { live: null, done: {}, now: 0 };

function step(clock: Clock, running: boolean, currentId: string | undefined, now: number): Clock {
  let { live, done } = clock;
  // The step that was running stopped: done, failed, stopped or another step took over. Freeze its time.
  if (live && (!running || live.id !== currentId)) {
    done = { ...done, [live.id]: now - live.start };
    live = null;
  }
  // A step starts (or starts again after a retry): time it from now.
  if (running && currentId && !live) {
    const rest = { ...done };
    delete rest[currentId];
    done = rest;
    live = { id: currentId, start: now };
  }
  return { live, done, now };
}

/**
 * Live per-step timer for AgentPlan, from real plan state: the clock starts when a step becomes the
 * current one while the plan runs, ticks once a second, and freezes on the row when the step stops.
 * Times live in this component only (no step field), so a remount starts with no past times.
 * Returns the elapsed milliseconds for a step, or undefined when it was never timed here.
 */
export function useStepTimes(running: boolean, currentId: string | undefined): (id: string) => number | undefined {
  const [clock, setClock] = useState<Clock>(START);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setClock((current) => step(current, running, currentId, performance.now()));
    });
    if (!running || !currentId) {
      return () => {
        cancelled = true;
      };
    }
    const timer = window.setInterval(() => {
      setClock((current) => ({ ...current, now: performance.now() }));
    }, 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [running, currentId]);

  return (id: string) => {
    if (clock.live?.id === id) return Math.max(0, clock.now - clock.live.start);
    return clock.done[id];
  };
}

/** 4s, 59s, 1m 04s, 12m 30s. Whole seconds; the timer ticks once a second. */
export function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
}
