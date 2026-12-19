"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { presetState } from "@/lib/theme-playground";
import { PreviewFallbackProvider, ThemeScope } from "../ThemeScope";

const DARK_QUERY = "(prefers-color-scheme: dark)";

type Mode = "light" | "dark";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useSystemMode(): Mode {
  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(DARK_QUERY).matches ? "dark" : "light"),
    () => "light" as const,
  );
}

const ModeContext = createContext<{ mode: Mode; setMode: (mode: Mode) => void } | null>(null);

/**
 * The page's light or dark mode: the visitor's system setting until they pick one with the nav's
 * switch (not saved, and the docs' own choice is ignored). The server and first paint render light.
 */
export function useHomeMode(): Mode {
  const context = useContext(ModeContext);
  const system = useSystemMode();
  return context?.mode ?? system;
}

/** Sets the page's mode, for the nav's light and dark switch. */
export function useSetHomeMode(): (mode: Mode) => void {
  return useContext(ModeContext)?.setMode ?? (() => {});
}

/**
 * The Nistha preset, the same one the canvas screen opens in, so the page and the screen share one
 * light and one dark ground. Kit previews inside the page use it too.
 */
export function HomeTheme({ className, children }: { className?: string; children: ReactNode }) {
  const system = useSystemMode();
  const [picked, setPicked] = useState<Mode | null>(null);
  const mode = picked ?? system;
  const theme = presetState("nistha", mode);
  return (
    <ModeContext.Provider value={{ mode, setMode: setPicked }}>
      <ThemeScope theme={theme} className={className}>
        <PreviewFallbackProvider value={theme}>{children}</PreviewFallbackProvider>
      </ThemeScope>
    </ModeContext.Provider>
  );
}
