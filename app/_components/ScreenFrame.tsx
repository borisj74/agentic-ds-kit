"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_THEME, readStoredTheme, type ThemeState } from "@/lib/theme-playground";
import type { ScreenState } from "@/lib/screens";
import { SCREEN_DEMOS, SCREEN_STORIES } from "./screens";
import { ThemeScope } from "./ThemeScope";
import styles from "../playground.module.css";

/** How long the story's last beat holds before it plays again. */
const REPLAY_HOLD_MS = 3000;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReduced(notify: () => void) {
  const list = window.matchMedia(REDUCED_MOTION);
  list.addEventListener("change", notify);
  return () => list.removeEventListener("change", notify);
}

/**
 * One screen alone in the viewport, for the screen pages' iframe preview and "Open full screen".
 * No <main> here: a screen renders its own. Follows the saved theme; `mode` from the URL sets
 * light or dark and `state` picks default, loading or empty. On a screen with a story, `live`
 * plays it while the frame is in view (an IntersectionObserver's implicit root is the top page's
 * viewport, so this works inside the docs iframe), holds it out of view, and plays it again after
 * a short hold at the end. With reduced motion the screen shows the last beat and stays there.
 */
export function ScreenFrame({ slug, mode, state }: { slug: string; mode?: string; state: ScreenState }) {
  const Demo = SCREEN_DEMOS[slug];
  const live = state === "live" && SCREEN_STORIES.has(slug);
  const [stored, setStored] = useState<ThemeState | null>(null);
  const [inView, setInView] = useState(false);
  const [round, setRound] = useState(0);
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_MOTION).matches, () => false);

  useEffect(() => {
    const read = () => setStored(readStoredTheme());
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);

  useEffect(() => {
    if (!live) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, [live]);

  // The end holds a moment, then the story plays again from its first beat. Not with reduced motion:
  // there the end is the frame to keep.
  const [ended, setEnded] = useState(0);
  const onEnd = useCallback(() => setEnded((count) => count + 1), []);
  useEffect(() => {
    if (!live || reduced || ended === 0) return;
    const timer = window.setTimeout(() => setRound((count) => count + 1), REPLAY_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [live, reduced, ended]);

  const base = stored ?? DEFAULT_THEME;
  const theme: ThemeState = mode === "dark" || mode === "light" ? { ...base, mode } : base;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme.mode);
  }, [theme.mode]);

  return (
    <ThemeScope theme={theme} className={styles.frameScreen}>
      {Demo ? <Demo key={round} state={state} live={live ? { paused: !inView, onEnd } : undefined} /> : null}
    </ThemeScope>
  );
}
