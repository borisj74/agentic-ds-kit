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
 * Ink greys with the Nistha brand colour, so the logo and the page's calls to action are the only
 * brand colour. Kit previews inside the page fall back to plain Ink.
 */
export function HomeTheme({ className, children }: { className?: string; children: ReactNode }) {
  const mode = useHomeMode();
  const brand = presetState("nistha", mode);
  const theme = { ...presetState("ink", mode), brand: brand.brand, step: brand.step };
  return (
    <ThemeScope theme={theme} className={className}>
      <PreviewFallbackProvider value={presetState("ink", mode)}>{children}</PreviewFallbackProvider>
    </ThemeScope>
  );
}

/**
 * A band that is always dark (the setup steps and the closing call to action), in both page modes.
 * Kit parts inside it read the dark Ink theme, so they need no local colours.
 */
export function HomeInverse({ className, children }: { className?: string; children: ReactNode }) {
  const brand = presetState("nistha", "dark");
  const theme = { ...presetState("ink", "dark"), brand: brand.brand, step: brand.step };
  return (
    <ThemeScope theme={theme} className={className}>
      <PreviewFallbackProvider value={presetState("ink", "dark")}>{children}</PreviewFallbackProvider>
    </ThemeScope>
  );
}
