"use client";

import { useId, useRef, useState } from "react";
import { Check, CircleCheck, CircleHelp, CircleX, Inbox, ShieldAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { ApprovalCard } from "../ApprovalCard";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { DecisionCard } from "../DecisionCard";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { Pagination } from "../Pagination";
import { SegmentedControl } from "../SegmentedControl";
import { Skeleton } from "../Skeleton";
import { Tooltip } from "../Tooltip";
import { cx } from "../shared/cx";
import { arrivalProps, useArrivalGlide, useArrivals } from "../shared/useArrivals";
import type { AgentInboxFilter, AgentInboxItem, AgentInboxItemType, AgentInboxProps } from "./AgentInbox.types";
import { LoadError } from "../LoadError";
import styles from "./AgentInbox.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { AgentInboxProps, AgentInboxItem, AgentInboxItemType, AgentInboxFilter } from "./AgentInbox.types";

const TYPE_LABEL: Record<AgentInboxItemType, string> = {
  approval: "Approval",
  question: "Question",
  failure: "Failure",
  recap: "Recap",
};

const FILTER_LABEL: Record<AgentInboxFilter, string> = {
  all: "All",
  approval: "Approvals",
  question: "Questions",
  failure: "Failures",
  recap: "Recaps",
};

const TYPE_ICON = { approval: ShieldAlert, question: CircleHelp, failure: CircleX, recap: CircleCheck } as const;

const EMPTY_FILTER: Record<Exclude<AgentInboxFilter, "all">, string> = {
  approval: "No approvals waiting",
  question: "No questions waiting",
  failure: "No failed runs",
  recap: "No recaps yet",
};

type DetailHandlers = Pick<
  AgentInboxProps,
  "onApprove" | "onDeny" | "onAnswer" | "onRetryItem" | "onViewDiff" | "onOpenTrail" | "renderDetail"
>;

function Detail({ item, props }: { item: AgentInboxItem; props: DetailHandlers }) {
  const [answer, setAnswer] = useState("");
  if (props.renderDetail) return <>{props.renderDetail(item)}</>;

  if (item.type === "approval" && item.approval) {
    return (
      <ApprovalCard
        className={styles.embedded}
        title={item.approval.title}
        description={item.approval.description}
        risk={item.approval.risk}
        action={item.approval.action}
        onApprove={() => props.onApprove?.(item.id)}
        onDeny={() => props.onDeny?.(item.id)}
      />
    );
  }

  if (item.type === "question" && item.question) {
    return (
      <DecisionCard
        className={styles.embedded}
        title={`${item.agentName} asks`}
        meta={item.question.meta}
        question={item.question.question}
        options={item.question.options}
        allowFreeText={item.question.allowFreeText}
        value={answer}
        onValueChange={setAnswer}
        onConfirm={() => props.onAnswer?.(item.id, answer)}
      />
    );
  }

  const Icon = TYPE_ICON[item.type];
  return (
    <div className={cx(styles.detail, styles[item.type])}>
      <p className={styles.detailHead}>
        <Icon size={16} strokeWidth={ICON_STROKE} className={styles.detailIcon} aria-hidden="true" />
        <span className={styles.detailTitle}>{item.detail?.heading ?? `${item.agentName} · ${item.type === "recap" ? "done" : "failed"}`}</span>
        {item.detail?.meta ? <span className={styles.detailMeta}>{item.detail.meta}</span> : null}
      </p>
      {item.detail?.lines?.length ? (
        <ul className={styles.lines}>
          {item.detail.lines.map((line) => (
            <li key={line} className={styles.line}>
              {item.type === "recap" ? <Check size={12} className={styles.metaIcon} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
              {line}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.preview}>{item.preview}</p>
      )}
      <div className={styles.detailActions}>
        {item.type === "recap" && props.onViewDiff ? (
          <Button size="sm" appearance="outline" mode="neutral" iconStart="FileDiff" onClick={() => props.onViewDiff?.(item.id)}>
            View diff
          </Button>
        ) : null}
        {item.type === "failure" && props.onRetryItem ? (
          <Button size="sm" appearance="outline" mode="neutral" iconStart="RotateCcw" onClick={() => props.onRetryItem?.(item.id)}>
            Retry run
          </Button>
        ) : null}
        {props.onOpenTrail ? (
          <Button size="sm" appearance="ghost" mode="neutral" iconStart="ArrowRight" onClick={() => props.onOpenTrail?.(item.id)}>
            Open trail
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * A queue of what agents need from you, one at a time: the selected item (or the first one) shows
 * in full with a pager, and the rest wait under Up next as one-line rows.
 */
export function AgentInbox(props: AgentInboxProps) {
  const {
    items,
    title = "Agent inbox",
    selectedId,
    onSelect,
    filter = "all",
    onFilterChange,
    onMarkAllRead,
    onApprove,
    onDeny,
    onAnswer,
    onRetryItem,
    onViewDiff,
    onOpenTrail,
    renderDetail,
    loading = false,
    error,
    onRetry,
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const focusId = useId();
  const queueLabelId = useId();
  const focusRef = useRef<HTMLDivElement>(null);
  const queueRef = useRef<HTMLUListElement>(null);

  const unread = items.filter((item) => !item.read).length;
  const shown = filter === "all" ? items : items.filter((item) => item.type === filter);
  // Nothing picked (or the pick is filtered out): the first shown item takes the focus.
  const focused = shown.find((item) => item.id === selectedId) ?? shown[0];
  const focusedIndex = focused ? shown.indexOf(focused) : -1;
  const queue = focused ? shown.filter((item) => item !== focused) : [];

  // Motion only for live changes: rows that arrive after the first render, and a focus that changes
  // after one was first shown. The first load stays still.
  const arrived = useArrivals(items.map((item) => item.id));
  useArrivalGlide(queueRef, arrived);
  const [lastFocus, setLastFocus] = useState(focused?.id);
  const [focusSwapped, setFocusSwapped] = useState(false);
  if (lastFocus !== focused?.id) {
    setLastFocus(focused?.id);
    if (lastFocus !== undefined) setFocusSwapped(true);
  }

  // A queue row leaves the list once picked, so keyboard focus moves to the item it opened.
  function pickFromQueue(id: string) {
    onSelect?.(id);
    requestAnimationFrame(() => {
      const region = focusRef.current;
      if (!region) return;
      region.focus({ preventScroll: true });
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      region.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
  }

  let body;
  if (loading) {
    body = (
      <div className={styles.loading} aria-busy="true">
        <div className={styles.skeletonFocus}>
          <Skeleton width="30%" size="sm" />
          <Skeleton width="55%" />
          <Skeleton width="90%" size="sm" />
          <Skeleton width="70%" size="sm" />
        </div>
        <div className={styles.skeletonQueue}>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className={styles.skeletonRow}>
              <Skeleton shape="circle" width="var(--space-4)" />
              <Skeleton width="25%" size="sm" />
              <Skeleton width="50%" size="sm" />
            </div>
          ))}
        </div>
      </div>
    );
  } else if (error) {
    body = <LoadError size="md" message={error} onRetry={onRetry} />;
  } else if (items.length === 0) {
    body = <Empty icon="Inbox" title="All caught up" description="Approvals, questions, failures and recaps from your agents land here." />;
  } else if (!focused) {
    body = (
      <Empty
        icon="Filter"
        title={EMPTY_FILTER[filter as Exclude<AgentInboxFilter, "all">]}
        description="Agents ask here when they need you. Clear the filter to see everything."
      />
    );
  } else {
    body = (
      <>
        <div
          ref={focusRef}
          id={focusId}
          className={styles.focus}
          role="region"
          aria-label={`${TYPE_LABEL[focused.type]} from ${focused.agentName}`}
          aria-live="polite"
          tabIndex={-1}
        >
          <div className={styles.focusMeta}>
            <span className={cx(styles.dot, !focused.read && styles.dotUnread)} aria-hidden="true" />
            <span className={styles.focusType}>{TYPE_LABEL[focused.type]}</span>
            {!focused.read ? <span className={styles.srOnly}>, unread</span> : null}
            <span className={styles.focusTime}>
              {focused.time ? `· ${focused.type === "approval" || focused.type === "question" ? "waiting " : ""}${focused.time}` : null}
            </span>
            {shown.length > 1 ? (
              <Pagination
                className={styles.pager}
                compact
                size="sm"
                aria-label={`${FILTER_LABEL[filter]} items`}
                page={focusedIndex + 1}
                pageCount={shown.length}
                onPageChange={(page) => {
                  const next = shown[page - 1];
                  if (next) onSelect?.(next.id);
                }}
              />
            ) : null}
          </div>
          <div key={focused.id} className={cx(styles.focusBody, focusSwapped && styles.swapped)}>
            <Detail item={focused} props={{ onApprove, onDeny, onAnswer, onRetryItem, onViewDiff, onOpenTrail, renderDetail }} />
          </div>
        </div>
        {queue.length > 0 ? (
          <div className={styles.queue}>
            <p id={queueLabelId} className={styles.queueLabel} aria-live="polite">
              Up next · {queue.length}
            </p>
            <ul ref={queueRef} className={styles.list} aria-labelledby={queueLabelId}>
              {queue.map((item) => {
                const Icon = TYPE_ICON[item.type];
                return (
                  <li key={item.id} className={styles.cell} {...arrivalProps(arrived, item.id)}>
                    <button
                      type="button"
                      className={cx(styles.row, styles[item.type], item.read && styles.read)}
                      aria-controls={focusId}
                      onClick={() => pickFromQueue(item.id)}
                    >
                      {/* Unread dot in a fixed slot, so read rows keep their icons in the same lane. */}
                      <span className={cx(styles.dot, !item.read && styles.dotUnread)} aria-hidden="true" />
                      <Icon size={16} strokeWidth={ICON_STROKE} className={styles.typeIcon} aria-hidden="true" />
                      <span className={styles.agent}>{item.agentName}</span>
                      <span className={styles.srOnly}>
                        , {TYPE_LABEL[item.type]}
                        {!item.read ? ", unread" : ""}:
                      </span>
                      <span className={styles.rowPreview}>{item.preview}</span>
                      <span className={styles.time}>{item.time}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </>
    );
  }

  const filters: AgentInboxFilter[] = ["all", "approval", "question", "failure", "recap"];
  const canMarkAll = Boolean(onMarkAllRead && unread && !loading && !error);

  return (
    <section {...rest} {...nisthaAttr("agentinbox", rest)} ref={ref} className={cx(styles.inbox, className)} aria-labelledby={titleId}>
      <header className={styles.header}>
        <Inbox size={16} strokeWidth={ICON_STROKE} className={styles.titleIcon} aria-hidden="true" />
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        {unread && !loading && !error ? (
          <Badge tone="primary" size="sm">
            {`${unread} unread`}
          </Badge>
        ) : null}
        {canMarkAll ? (
          // Narrow: the toolbar has no room beside the filter, so Mark all read moves up as an icon.
          <span className={styles.markIcon}>
            <Tooltip content="Mark all read">
              <IconButton icon="CheckCheck" ariaLabel="Mark all read" size="sm" appearance="ghost" mode="neutral" onClick={onMarkAllRead} />
            </Tooltip>
          </span>
        ) : null}
      </header>
      {items.length > 0 && !loading && !error && (onFilterChange || canMarkAll) ? (
        <div className={styles.toolbar}>
          {onFilterChange ? (
            <SegmentedControl
              className={styles.filter}
              size="sm"
              ariaLabel="Filter"
              value={filter}
              onChange={(value) => onFilterChange(value as AgentInboxFilter)}
              items={filters.map((key) => ({ value: key, label: FILTER_LABEL[key] }))}
            />
          ) : (
            <span />
          )}
          {canMarkAll ? (
            <span className={styles.markText}>
              <Button size="sm" appearance="ghost" mode="neutral" iconStart="CheckCheck" onClick={onMarkAllRead}>
                Mark all read
              </Button>
            </span>
          ) : null}
        </div>
      ) : null}
      {body}
    </section>
  );
}
