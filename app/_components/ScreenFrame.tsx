"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_THEME, readStoredTheme, type ThemeState } from "@/lib/theme-playground";
import type { ScreenState } from "@/lib/screens";
import { SCREEN_DEMOS } from "./screens";
import { listenStory, postStory } from "./storyChannel";
import { ThemeScope } from "./ThemeScope";
import styles from "../playground.module.css";

/**
 * One screen alone in the viewport, for the screen pages' iframe preview and "Open full screen".
 * No <main> here: a screen renders its own. Follows the saved theme; `mode` from the URL sets
 * light or dark and `state` picks default, loading or empty. `run` (with ?simulate=live) plays the
 * screen's story; the screen page pauses it and hears its end over the story channel.
 */
export function ScreenFrame({ slug, mode, state, run }: { slug: string; mode?: string; state: ScreenState; run?: string }) {
  const Demo = SCREEN_DEMOS[slug];
  const [stored, setStored] = useState<ThemeState | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!run) return;
    return listenStory(run, (message) => {
      if (message.type === "pause") setPaused(message.paused);
    });
  }, [run]);

  const onEnd = useCallback(() => {
    if (run) postStory({ type: "end", run });
  }, [run]);

  useEffect(() => {
    const read = () => setStored(readStoredTheme());
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);

  const base = stored ?? DEFAULT_THEME;
  const theme: ThemeState = mode === "dark" || mode === "light" ? { ...base, mode } : base;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme.mode);
  }, [theme.mode]);

  return (
    <ThemeScope theme={theme} className={styles.frameScreen}>
      {Demo ? <Demo state={state} live={run ? { paused, onEnd } : undefined} /> : null}
    </ThemeScope>
  );
}
