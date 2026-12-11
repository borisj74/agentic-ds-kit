"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ActivityFeed } from "../ActivityFeed";
import { AgentLanes } from "../AgentLanes";
import { ApprovalCard } from "../ApprovalCard";
import { Button } from "../Button";
import { Card } from "../Card";
import { DecisionCard } from "../DecisionCard";
import { ListView } from "../ListView";
import { SegmentedControl } from "../SegmentedControl";
import { AgentStatusIcon, AgentStatusMark } from "../shared/agentStatus";
import { cx } from "../shared/cx";
import {
  ACTION_ASK,
  ACTION_REVIEW,
  AGENT_OVERVIEW_FILTERS,
  capRail,
  DECISION_APPROVE,
  DECISION_REJECT,
  FILTER_LABEL,
  filterCounts,
  formatClock,
  lanesFor,
  leadLine,
  railFor,
  railNote,
  requestsFor,
  rowsFor,
  statusOf,
  triageFor,
} from "./agentOverview.logic";
import type { AgentOverviewFilter, AgentOverviewProps, AgentOverviewView } from "./AgentOverview.types";
import styles from "./AgentOverview.module.css";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import { useArrivals, useStatusChanges } from "../shared/useArrivals";

export type {
  AgentOverviewProps,
  AgentOverviewAgent,
  AgentOverviewEvent,
  AgentOverviewFilter,
  AgentOverviewSubAgent,
  AgentOverviewView,
} from "./AgentOverview.types";

const MINUTE = 60_000;
const LANE_SPANS = [10 * MINUTE, 30 * MINUTE];

const LIST_EMPTY: Record<AgentOverviewFilter, { title: string; description: string }> = {
  all: { title: "No agents yet", description: "Agents show here once they start work." },
  running: { title: "No agents running", description: "Running agents show here." },
  "needs-you": { title: "No agent is waiting on you", description: "Agents that need an approval show here." },
  failed: { title: "No failed runs", description: "Agents whose run failed show here." },
};

function useClock(controlled: number | undefined) {
  const [tick, setTick] = useState(() => controlled ?? Date.now());
  useEffect(() => {
    if (controlled !== undefined) return;
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [controlled]);
  return controlled ?? tick;
}

/**
 * Block: the agent home. What needs you (one request, the rest counted), a Triage card (failed
 * agents with their reason, Review and Retry, then one quiet line for the rest and every agent one
 * click away), and the latest events since the last visit on the shared rail. A Timeline view shows
 * the same agents on one time axis (AgentLanes) on wide screens.
 */
export function AgentOverview(props: AgentOverviewProps) {
  const {
    agents,
    events,
    since,
    now: nowProp,
    filter: filterProp,
    defaultFilter = "all",
    onFilterChange,
    view: viewProp,
    defaultView = "list",
    onViewChange,
    onApprove,
    onReject,
    onRetry,
    onReview,
    onAsk,
    onNewTask,
    railLimit = 3,
    title = "Agents",
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const needsId = useId();
  const failedId = useId();
  const allId = useId();
  const now = useClock(nowProp);
  const [innerFilter, setInnerFilter] = useState<AgentOverviewFilter>(defaultFilter);
  const filter = filterProp ?? innerFilter;
  const [innerView, setInnerView] = useState<AgentOverviewView>(defaultView);
  const view = viewProp ?? innerView;
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [pickedSpan, setPickedSpan] = useState<number | null>(null);
  const [decision, setDecision] = useState<string | undefined>(undefined);
  const [showAll, setShowAll] = useState(false);

  // Minute resolution is enough for the rail; it keeps it still between ticks.
  const minute = Math.floor(now / MINUTE) * MINUTE;
  const counts = useMemo(() => filterCounts(agents, events), [agents, events]);
  const requests = useMemo(() => requestsFor(events), [events]);
  const request = requests[0];
  const rows = useMemo(
    () => rowsFor(agents, events, filter, request?.agentId, { review: Boolean(onReview), ask: Boolean(onAsk) }),
    [agents, events, filter, request?.agentId, onReview, onAsk],
  );
  const triage = useMemo(() => triageFor(agents, events), [agents, events]);
  // An agent that turns done or failed live draws its check or cross in once, and a failure that
  // arrives live rises into Triage; a first load stays still.
  const changed = useStatusChanges(agents.map((agent) => [agent.id, statusOf(agent, events)] as const));
  const arrived = useArrivals(triage.failed.map((row) => row.agentId));
  const fullRail = useMemo(() => railFor(agents, events, since, minute), [agents, events, since, minute]);
  const rail = useMemo(() => capRail(fullRail, railLimit), [fullRail, railLimit]);
  const lanes = useMemo(() => lanesFor(agents, events, filter), [agents, events, filter]);
  const requestAgent = request ? (agents.find((agent) => agent.id === request.agentId)?.name ?? request.agentId) : "";
  const more = requests.length - 1;
  const span = pickedSpan ?? LANE_SPANS[1];
  const timeline = view === "timeline";
  // Timeline lives in the All agents panel, so picking it opens the panel; so does an empty block.
  const allOpen = showAll || timeline || agents.length === 0;

  function drawClass(agentId: string, status: string) {
    return changed.has(agentId) && (status === "done" || status === "failed") ? motion.strokeDraw : undefined;
  }

  function changeFilter(next: AgentOverviewFilter) {
    if (filterProp === undefined) setInnerFilter(next);
    setOpenTaskId(null);
    onFilterChange?.(next);
  }

  function changeView(next: AgentOverviewView) {
    if (viewProp === undefined) setInnerView(next);
    setOpenTaskId(null);
    onViewChange?.(next);
  }

  function rowAction(agentId: string, actionId: string) {
    if (actionId === ACTION_REVIEW) onReview?.(agentId);
    else if (actionId === ACTION_ASK) onAsk?.(agentId);
  }

  const needsMark = request ? (
    <>
      <AgentStatusMark status="needs-you" />
      <span>{`${requestAgent} · ${formatClock(request.start)}`}</span>
    </>
  ) : null;

  const list = (
    <ListView
      label="All agents"
      size="sm"
      items={rows.map(({ item, status }) => ({
        ...item,
        icon: <AgentStatusIcon status={status} size={16} className={drawClass(item.id, status)} />,
      }))}
      onAction={rowAction}
      empty={{ ...LIST_EMPTY[filter], icon: "Filter" }}
    />
  );

  const quiet = triage.quiet;

  return (
    <section {...rest} {...nisthaAttr("agentoverview", rest)} ref={ref} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <header className={styles.head}>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{leadLine(agents, events, since)}</p>
        </div>
        <div className={styles.headActions}>
          <SegmentedControl
            className={styles.viewToggle}
            size="sm"
            ariaLabel="View"
            value={view}
            onChange={(value) => changeView(value as AgentOverviewView)}
            items={[
              { value: "list", label: "List" },
              { value: "timeline", label: "Timeline" },
            ]}
          />
          {onNewTask ? (
            <Button size="sm" appearance="outline" mode="neutral" iconStart="Plus" onClick={onNewTask}>
              New task
            </Button>
          ) : null}
        </div>
      </header>

      {/* New requests are announced politely; focus never jumps to them. */}
      <p className={styles.srOnly} aria-live="polite">
        {requests.length ? `${requests.length} ${requests.length === 1 ? "request needs" : "requests need"} you` : ""}
      </p>

      <div className={cx("layout-split--primary", styles.columns)}>
        <div className={styles.column}>
          {request ? (
            <section className={styles.needs} aria-labelledby={needsId}>
              <h3 id={needsId} className={styles.srOnly}>
                {`${requestAgent} asks`}
              </h3>
              {request.action ? (
                <ApprovalCard
                  key={request.id}
                  className={styles.needsCard}
                  eyebrow={needsMark}
                  title={request.ask ?? request.title}
                  description={request.ask && request.ask !== request.title ? request.title : undefined}
                  risk={request.risk}
                  action={request.action}
                  onApprove={() => onApprove?.(request.id)}
                  onDeny={() => onReject?.(request.id)}
                />
              ) : (
                <>
                  <p className={styles.needsMeta}>{needsMark}</p>
                  <DecisionCard
                    key={request.id}
                    title={`${requestAgent} asks`}
                    question={request.ask ?? request.title}
                    meta={request.ask && request.ask !== request.title ? request.title : undefined}
                    options={[
                      { id: DECISION_APPROVE, label: "Approve" },
                      { id: DECISION_REJECT, label: "Deny" },
                    ]}
                    value={decision}
                    onValueChange={setDecision}
                    onConfirm={() => {
                      if (decision === DECISION_APPROVE) onApprove?.(request.id);
                      else if (decision === DECISION_REJECT) onReject?.(request.id);
                      setDecision(undefined);
                    }}
                  />
                </>
              )}
              {more > 0 ? <p className={styles.more}>{`${more} more ${more === 1 ? "request" : "requests"} waiting`}</p> : null}
            </section>
          ) : null}

          <Card size="sm" className={styles.triage}>
            <div className={styles.triageBody}>
            {triage.failed.length ? (
              <section className={styles.failed} aria-labelledby={failedId}>
                <h3 id={failedId} className={styles.groupTitle}>
                  Failed <span className={styles.groupCount}>{triage.failed.length}</span>
                </h3>
                <ul className={styles.failedList}>
                  {triage.failed.map((row) => {
                    const arrival = arrived.has(row.agentId);
                    const retry = row.retryLabel && onRetry && row.eventId ? row.eventId : undefined;
                    return (
                      <li key={row.agentId} className={cx(styles.failedRow, arrival && motion.riseIn)}>
                        <AgentStatusIcon status="failed" size={16} className={cx(styles.failedIcon, drawClass(row.agentId, "failed"))} />
                        <div className={styles.failedText}>
                          <p className={styles.failedTitle}>{row.title}</p>
                          {row.detail ? <p className={styles.failedDetail}>{row.detail}</p> : null}
                        </div>
                        {onReview || retry ? (
                          <div className={styles.failedActions}>
                            {/* Kit Button keeps its visible text as its name, so a hidden span names it for its agent. */}
                            {onReview ? (
                              <span id={`${failedId}-${row.agentId}-review`} className={styles.srOnly}>
                                {`Review ${row.name}`}
                              </span>
                            ) : null}
                            {retry ? (
                              <span id={`${failedId}-${row.agentId}-retry`} className={styles.srOnly}>
                                {`${row.retryLabel} · ${row.name}`}
                              </span>
                            ) : null}
                            {onReview ? (
                              <Button
                                size="sm"
                                appearance="ghost"
                                mode="neutral"
                                aria-labelledby={`${failedId}-${row.agentId}-review`}
                                onClick={() => onReview(row.agentId)}
                              >
                                Review
                              </Button>
                            ) : null}
                            {retry ? (
                              <Button
                                size="sm"
                                appearance="outline"
                                mode="neutral"
                                iconStart="RefreshCw"
                                aria-labelledby={`${failedId}-${row.agentId}-retry`}
                                onClick={() => onRetry?.(retry)}
                              >
                                {row.retryLabel as string}
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            {triage.failed.length ? <hr className={styles.divider} /> : null}

            <div className={styles.quiet}>
              {quiet.lead ? (
                <AgentStatusIcon status={quiet.lead.status} size={16} className={drawClass(quiet.lead.agentId, quiet.lead.status)} />
              ) : null}
              <p className={styles.quietText}>
                {quiet.lead ? (
                  <>
                    <span className={styles.quietName}>{quiet.lead.name}</span> {quiet.lead.text}
                    {quiet.more > 0 ? ` · ${quiet.more} more` : null}
                  </>
                ) : (
                  "Nothing else to look at"
                )}
              </p>
              <div className={styles.quietEnd}>
                <span className={styles.quietCount}>{`${quiet.running} running`}</span>
                {agents.length && !timeline ? (
                  <Button
                    size="sm"
                    appearance="ghost"
                    mode="neutral"
                    aria-expanded={allOpen}
                    aria-controls={allId}
                    onClick={() => setShowAll((open) => !open)}
                  >
                    {allOpen ? "Hide agents" : `All ${agents.length} ${agents.length === 1 ? "agent" : "agents"}`}
                  </Button>
                ) : null}
              </div>
            </div>

            {allOpen ? (
              <section id={allId} className={styles.all} aria-label="All agents">
                <SegmentedControl
                  size="sm"
                  ariaLabel="Show agents"
                  value={filter}
                  onChange={(value) => changeFilter(value as AgentOverviewFilter)}
                  items={AGENT_OVERVIEW_FILTERS.map((key) => ({ value: key, label: `${FILTER_LABEL[key]} ${counts[key]}` }))}
                />
                {/* Timeline needs width: below the small breakpoint the list shows instead. */}
                <div className={cx(styles.list, timeline && styles.listUnderTimeline)}>{list}</div>
                {timeline ? (
                  <div className={styles.lanes}>
                    <AgentLanes
                      agents={lanes.agents}
                      tasks={lanes.tasks}
                      now={now}
                      span={span}
                      spans={LANE_SPANS}
                      onSpanChange={setPickedSpan}
                      openTaskId={openTaskId}
                      onOpenTaskChange={setOpenTaskId}
                      onApprove={(id) => {
                        setOpenTaskId(null);
                        onApprove?.(id);
                      }}
                      onReject={(id) => {
                        setOpenTaskId(null);
                        onReject?.(id);
                      }}
                    />
                  </div>
                ) : null}
              </section>
            ) : null}
            </div>
          </Card>
        </div>

        <div className={cx(styles.column, styles.since)}>
          <ActivityFeed
            variant="history"
            title={`Since ${formatClock(since)}`}
            description={railNote(rail.events.length, rail.earlier)}
            events={rail.events}
            now={now}
          />
        </div>
      </div>
    </section>
  );
}
