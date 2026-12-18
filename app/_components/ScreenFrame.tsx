"use client";

import { useEffect, useState } from "react";
import { DEFAULT_THEME, PRESETS, presetState, readStoredTheme, type PresetId, type ThemeState } from "@/lib/theme-playground";
import type { ScreenState } from "@/lib/screens";
import { SCREEN_DEMOS } from "./screens";
import { ThemeScope } from "./ThemeScope";
import frame from "./BlockFrame.module.css";
import styles from "../playground.module.css";

/**
 * One screen alone in the viewport, for the screen pages' iframe preview and "Open full screen".
 * No <main> here: a screen renders its own. Follows the saved theme; `mode` from the URL sets
 * light or dark and `state` picks default, loading or empty. A parent page on the same origin can
 * repaint it without a reload by posting
 * `{ type: "nistha-frame-theme", preset, mode }` (the landing's designer lens).
 */

const THEME_MESSAGE = "nistha-frame-theme";

function isPreset(value: unknown): value is Exclude<PresetId, "custom"> {
  return PRESETS.some((item) => item.id === value);
}
export function ScreenFrame({ slug, mode, state }: { slug: string; mode?: string; state: ScreenState }) {
  const Demo = SCREEN_DEMOS[slug];
  const [stored, setStored] = useState<ThemeState | null>(null);
  const [posted, setPosted] = useState<ThemeState | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: unknown; preset?: unknown; mode?: unknown } | null;
      if (!data || data.type !== THEME_MESSAGE || !isPreset(data.preset)) return;
      setPosted(presetState(data.preset, data.mode === "dark" ? "dark" : "light"));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const read = () => setStored(readStoredTheme());
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);

  const base = stored ?? DEFAULT_THEME;
  const theme: ThemeState = posted ?? (mode === "dark" || mode === "light" ? { ...base, mode } : base);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme.mode);
  }, [theme.mode]);

  return (
    <ThemeScope theme={theme} className={`${styles.frameScreen} ${frame.framePad}`}>
      {Demo ? <Demo key={state} state={state} /> : null}
    </ThemeScope>
  );
}
