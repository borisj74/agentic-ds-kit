"use client";

import { IncidentTimelineScreen } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { incidentSample } from "../../../packages/kit/ui/IncidentTimelineScreen/incidentTimeline.sample";

/** The live Incident timeline with its sample story, in one of its page states. Empty is the incident just declared. */
export function IncidentTimelineDemo({ state }: { state: ScreenState }) {
  const stage = state === "awaiting-approval" || state === "mitigated" || state === "resolved" ? state : "investigating";
  const sample = incidentSample(stage);
  const declared = state === "empty";
  return (
    <IncidentTimelineScreen
      key={state}
      {...sample}
      events={declared ? [] : sample.events}
      tasks={declared ? [] : sample.tasks}
      comments={declared ? [] : sample.comments}
      loading={state === "loading"}
      error={state === "error" ? { title: "We couldn't load this incident", reference: "REQ-9C21-0412" } : null}
      onRetry={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
