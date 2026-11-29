import type { ComponentType } from "react";
import type { ScreenState } from "@/lib/screens";
import { SettingsPreferencesDemo } from "./SettingsPreferencesDemo";

/** The live demo each screen's preview frame renders, by docs slug, in a page state. */
export const SCREEN_DEMOS: Record<string, ComponentType<{ state: ScreenState }>> = {
  "settings-preferences": SettingsPreferencesDemo,
};
