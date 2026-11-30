"use client";

import { IncidentTimelineScreen, type IncidentTimelinePageState } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import type { ScreenDemoLive } from "../storyChannel";

/** The live Incident timeline with its sample story: a page state still, or the story playing. Empty is the incident just declared. */
export function IncidentTimelineDemo({ state, live }: { state: ScreenState; live?: ScreenDemoLive }) {
  return (
    <IncidentTimelineScreen
      key={live ? "live" : state}
      simulate={live ? "live" : (state as IncidentTimelinePageState)}
      simulatePaused={live?.paused}
      onSimulateEnd={live?.onEnd}
      onRetry={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
