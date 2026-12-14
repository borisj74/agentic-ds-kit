import contract from "../../packages/kit/contracts/screens/incident-timeline.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const incidentTimelineDoc: ScreenDoc = {
  slug: "incident-timeline",
  label: "Incident timeline",
  name: "IncidentTimelineScreen",
  contract: contract as ScreenContract,
  stateLabels: { default: "Investigating", empty: "Just declared" },
  lead: "The war room for a live billing incident: impact, owner and every event on one timeline.",
  details:
    "The header says how bad it is, where it stands, how long it has been open and who owns it, with one primary action that moves it on. Under it, the impact: charges not sent, money at risk, customers affected and what is recovered so far. The timeline is the hero: every system event, agent action, person's action and comment on one rail, split by Detected, Mitigated and Resolved, filtered by who did it, and each one opens in place with who, when, its tool call, logs and payload. When an agent proposes a fix, its row opens Review proposal and a person approves it in a Drawer. Beside it, the affected customers, the follow-up tasks and the notes. A resolved incident shows its postmortem on top. Import it once and pass your data and callbacks.",
  usage: `import { IncidentTimelineScreen } from "agentic-ds-kit";

export default function IncidentPage({ data, loading, error }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <IncidentTimelineScreen
      incident={data.incident}                 // title, severity, status, startedAt, mitigatedAt, resolvedAt, owner
      metrics={data.impact}                    // charges not sent, at risk, customers affected, recovered
      events={data.events}                     // system, agent and person events; newest first on the rail
      proposal={data.proposal}                 // an agent fix that waits for a person
      affected={data.affected}
      affectedTotal={data.customersAffected}
      affectedTotals={data.affectedTotals}     // { amount, byStatus }: the counts line and "378 more · $237,650"
      tasks={data.followUps}
      comments={data.notes}
      members={data.people}
      currentUserId={me.id}
      postmortem={data.postmortem}             // shown on top once resolved
      onStatusChange={(status) => save({ status })}
      onApprove={(id) => approve(id)}
      onDeny={(id) => deny(id)}
      onAction={(action, id) => handle(action, id)} // mark-mitigated | resolve | share-postmortem | complete-task | reopen-task | show-all-affected
      onComment={(body) => addNote(body)}
      onNavigate={(to, detail) => (to === "run" ? router.push(\`/runs/\${detail.runId}\`) : router.push(\`/\${to}\`))}
      loading={loading}
      error={error}                            // { title, reference? }: LoadError with Try again
      onRetry={refetch}
      workspace={{ name: "Northwind" }}
      user={{ id: me.id, name: me.name, email: me.email }}
    />
  );
}`,
};
