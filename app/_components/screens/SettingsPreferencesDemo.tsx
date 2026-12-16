"use client";

import { useState } from "react";
import { SettingsPreferencesScreen } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_SETTINGS_USER } from "./demoUser";

/** "10:42": the time of the last save, as the app would pass it. */
function clockTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** The live Settings / Preferences screen with its sample data, in one of its page states. */
export function SettingsPreferencesDemo({ state }: { state: ScreenState }) {
  const [savedAt, setSavedAt] = useState<string>();

  /** Resolves after a short wait, so Save changes shows its saving state, then stamps the time. */
  function pretendSave(): Promise<void> {
    return new Promise((resolve) =>
      window.setTimeout(() => {
        setSavedAt(clockTime(new Date()));
        resolve();
      }, 600),
    );
  }

  return (
    <SettingsPreferencesScreen
      user={DEMO_SETTINGS_USER}
      key={state}
      loading={state === "loading"}
      empty={state === "empty"}
      savedAt={savedAt}
      onSave={pretendSave}
      onNavigate={() => undefined}
      onForgetMemory={() => undefined}
    />
  );
}
