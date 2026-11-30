import { createStory } from "../shared/story";
import { incidentSample } from "./incidentTimeline.sample";
import type { IncidentTimelinePageState, IncidentTimelineScreenProps } from "./IncidentTimelineScreen.types";

const investigating = incidentSample("investigating");
const declaredMetrics = investigating.metrics.map((metric) => ({
  ...metric,
  value: metric.value.startsWith("$") ? "$0" : "0",
  ...(metric.meter ? { meter: { ...metric.meter, value: 0 } } : {}),
}));

/** The page state frames: the sample stages, the incident just declared, loading and error. */
function frame(state: IncidentTimelinePageState): Partial<IncidentTimelineScreenProps> {
  if (state === "awaiting-approval" || state === "mitigated" || state === "resolved") return incidentSample(state);
  if (state === "empty") return { ...investigating, events: [], tasks: [], comments: [] };
  if (state === "loading") return { ...investigating, loading: true };
  if (state === "error") return { ...investigating, error: { title: "We couldn't load this incident", reference: "REQ-9C21-0412" } };
  return investigating;
}

/**
 * The war room story: the run fails and the agent's events arrive while the impact counts tick, the
 * agent proposes a retry and the proposal docks, a person approves and the incident is mitigated, then
 * it resolves with the postmortem on top. Beats sit 2–2.4s apart; the docked proposal holds 3.5s.
 * The docs frame holds the resolved end 3.5s before it plays again.
 */
export const INCIDENT_STORY = createStory<IncidentTimelineScreenProps, IncidentTimelinePageState>(
  [
    {
      id: "declared",
      after: 0,
      props: { ...investigating, metrics: declaredMetrics, events: investigating.events.slice(0, 1), comments: [] },
    },
    { id: "first-events", after: 2000, props: { metrics: investigating.metrics, events: investigating.events.slice(0, 3) } },
    { id: "cause-found", after: 2000, props: { events: investigating.events, comments: investigating.comments } },
    { id: "proposal-docks", after: 2000, props: incidentSample("awaiting-approval") },
    { id: "approved-mitigated", after: 3500, props: incidentSample("mitigated") },
    { id: "resolved", after: 2400, props: incidentSample("resolved") },
  ],
  frame,
);
