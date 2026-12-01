"use client";

import { SettingsPreferencesScreen } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_SETTINGS_USER } from "./demoUser";

/** Resolves after a short wait, so Save changes shows its saving state. */
function pretendSave(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 600));
}

/** The live Settings / Preferences screen with its sample data, in one of its page states. */
export function SettingsPreferencesDemo({ state }: { state: ScreenState }) {
  return (
    <SettingsPreferencesScreen
      user={DEMO_SETTINGS_USER}
      key={state}
      loading={state === "loading"}
      empty={state === "empty"}
      onSave={pretendSave}
      onNavigate={() => undefined}
      onForgetMemory={() => undefined}
    />
  );
}
