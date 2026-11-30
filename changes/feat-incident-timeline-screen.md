### Added

- **IncidentTimelineScreen.** A new screen: the war room for a live billing incident. It has the shared app nav (Overview; in a Drawer below `--grid-breakpoint-md`) and a PageHeader with a Billing operations breadcrumb. The subtitle line shows the severity Badge (SEV-1 solid danger), the status Badge (Investigating, Mitigated or Resolved), the start time, a duration that counts once a minute ("Open 44m", then "Resolved in 3h 06m") and the owner. The one solid primary moves the incident on: Review proposal while an agent waits, Mark mitigated, Resolve incident, then Share postmortem. Below it:
  - **Proposal:** a warning Alert with an outline Review while the agent's proposal waits.
  - **Postmortem:** a resolved incident shows a Card on top with the summary, cause, impact, fix and open follow-ups.
  - **Impact:** a Scoreboard of charges not sent, at risk, customers affected, and recovered so far with a Meter.
  - **Timeline:** the hero. ActivityFeed `variant="agent"` in a Card, newest first. System events, agent actions, people's actions and comments share one rail, with Detected, Mitigated and Resolved marker rows between the phases. Open on an event shows a Drawer with who, when, the phase, the agent's ToolCallCard, the payload and a logs summary. The proposal event opens the kit ApprovalCard instead.
  - **Rail:** Tabs for Affected (customers with a status Badge), Actions (follow-up tasks with Done and Reopen) and Notes (CommentThread with a soft Comment). A Toast confirms each action.

  The rail sits beside the timeline and stays in view from `--grid-breakpoint-lg`, and goes under it below. Props: `incident`, `metrics`, `events`, `proposal`, `affected`, `affectedTotal`, `tasks`, `comments`, `members`, `currentUserId`, `postmortem`, `now`, `onStatusChange`, `onApprove`, `onDeny`, `onOpen`, `onAction`, `onComment`, `onNavigate`, `workspace`, `user`, `loading`, `error`, `onRetry`, `className`. Docs at `/screens/incident-timeline` with these states: Investigating, Loading, Just declared, Awaiting approval, Mitigated, Resolved and Error.
- **ActivityFeed `variant="agent"`: marker rows, actor kinds and Open.**
  - A row can be a marker (`{ id, kind: "marker", at, label, tone? }`). It shows its time, a dot in its tone on the rail, a Flag Badge and a rule across the row, and is not counted as a step.
  - `actor.kind` (`"agent"`, `"person"` or `"system"`) sets the rail Avatar: an info circle, a neutral circle or a neutral square.
  - `onOpen` adds an sm ghost Open to each step, named Open plus the sentence.

  Existing uses that pass none of these look and behave as before.

### Changed

- **Screen docs: the mitigated and resolved states.** A screen contract's `states.page` may list them, and the docs preview offers them.
