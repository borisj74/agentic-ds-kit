"use client";

import { useEffect, useState } from "react";
import { DEFAULT_THEME, readStoredTheme, type ThemeState } from "@/lib/theme-playground";
import type { ScreenState } from "@/lib/screens";
import { SCREEN_DEMOS } from "./screens";
import { ThemeScope } from "./ThemeScope";
import frame from "./BlockFrame.module.css";
import styles from "../playground.module.css";

/**
 * One screen alone in the viewport, for the screen pages' iframe preview and "Open full screen".
 * No <main> here: a screen renders its own. Follows the saved theme; `mode` from the URL sets
 * light or dark and `state` picks default, loading or empty.
 */
export function ScreenFrame({ slug, mode, state }: { slug: string; mode?: string; state: ScreenState }) {
  const Demo = SCREEN_DEMOS[slug];
  const [stored, setStored] = useState<ThemeState | null>(null);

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
    <ThemeScope theme={theme} className={`${styles.frameScreen} ${frame.framePad}`}>
      {Demo ? <Demo key={state} state={state} /> : null}
    </ThemeScope>
  );
}
