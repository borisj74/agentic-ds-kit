import type { ComponentType } from "react";
import type { ScreenState } from "@/lib/screens";
import { ReviewQueueDemo } from "./ReviewQueueDemo";
import { RunHandoffsDemo } from "./RunHandoffsDemo";
import { SettingsPreferencesDemo } from "./SettingsPreferencesDemo";

/** The live demo each screen's preview frame renders, by docs slug, in a page state. */
export const SCREEN_DEMOS: Record<string, ComponentType<{ state: ScreenState }>> = {
  "review-queue": ReviewQueueDemo,
  "run-handoffs": RunHandoffsDemo,
  "settings-preferences": SettingsPreferencesDemo,
};
