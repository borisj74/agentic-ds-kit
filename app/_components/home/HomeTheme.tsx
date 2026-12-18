"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { presetState } from "@/lib/theme-playground";
import { PreviewFallbackProvider, ThemeScope } from "../ThemeScope";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Light or dark from the visitor's system setting only. The landing page has no toggle and ignores
 * the docs' saved choice. The server and first paint render light.
 */
export function useHomeMode(): "light" | "dark" {
  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(DARK_QUERY).matches ? "dark" : "light"),
    () => "light" as const,
  );
}

/**
 * The Nistha preset, the same one the canvas screen opens in, so the page and the screen share one
 * light and one dark ground. Kit previews inside the page use it too.
 */
export function HomeTheme({ className, children }: { className?: string; children: ReactNode }) {
  const mode = useHomeMode();
  const theme = presetState("nistha", mode);
  return (
    <ThemeScope theme={theme} className={className}>
      <PreviewFallbackProvider value={theme}>{children}</PreviewFallbackProvider>
    </ThemeScope>
  );
}
