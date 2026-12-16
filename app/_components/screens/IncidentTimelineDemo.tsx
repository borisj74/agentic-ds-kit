"use client";

import { IncidentTimelineScreen, type IncidentTimelineScreenProps } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { incidentSample } from "../../../packages/kit/ui/IncidentTimelineScreen/incidentTimeline.sample";
import { DEMO_USER } from "./demoUser";

/** The sample props for one page state: the sample stages, the incident just declared, loading and error. */
function frame(state: ScreenState): Partial<IncidentTimelineScreenProps> {
  if (state === "awaiting-approval" || state === "mitigated" || state === "resolved") return incidentSample(state);
  const investigating = incidentSample("investigating");
  if (state === "empty") return { ...investigating, events: [], tasks: [], comments: [] };
  if (state === "loading") return { ...investigating, loading: true };
  if (state === "error") return { ...investigating, error: { title: "We couldn't load this incident", reference: "REQ-9C21-0412" } };
  return investigating;
}

/** The live Incident timeline with its sample data, in one of its page states. Empty is the incident just declared. */
export function IncidentTimelineDemo({ state }: { state: ScreenState }) {
  return (
    <IncidentTimelineScreen
      user={{ ...DEMO_USER, id: "alex" }}
      key={state}
      {...frame(state)}
      onRetry={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
