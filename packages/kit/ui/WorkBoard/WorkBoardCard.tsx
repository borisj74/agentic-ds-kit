"use client";

import type { ReactNode } from "react";
import { ArrowRight, Bot, CircleCheck, CircleX, Hand, RotateCw } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { ApprovalCard } from "../ApprovalCard";
import { Button } from "../Button";
import { Progress } from "../Progress";
import { Spinner } from "../Spinner";
import { cx } from "../shared/cx";
import type { WorkBoardAgentStatus, WorkBoardTask } from "./WorkBoard.types";
import styles from "./WorkBoard.module.css";

/** The word on the status line; the icon beside it is decorative, so status never rests on colour. */
const STATUS_WORD: Record<WorkBoardAgentStatus, string> = {
  running: "Running",
  waiting: "Waiting on you",
  failed: "Failed",
  done: "Done",
};

function StatusIcon({ status }: { status: WorkBoardAgentStatus }) {
  if (status === "running") return <Spinner size="sm" className={styles.liveIcon} aria-hidden="true" />;
  const Icon = status === "waiting" ? Hand : status === "failed" ? CircleX : CircleCheck;
  return <Icon size={12} strokeWidth={ICON_STROKE} className={styles.liveIcon} aria-hidden="true" />;
}

/**
 * The card's live content under its title, read-only: the agent's status line (word, agent name,
 * clock), then its step with a Progress bar, its failure reason or its result; or a handoff box.
 */
export function cardMeta(task: WorkBoardTask): ReactNode {
  const { agent, handoff } = task;
  if (!agent && !handoff) return undefined;
  return (
    <>
      {agent ? (
        <span className={styles.liveLine}>
          <span className={cx(styles.liveStatus, styles[agent.status])}>
            <StatusIcon status={agent.status} />
            <span className={styles.liveWord}>{STATUS_WORD[agent.status]}</span>
            <span className={styles.liveAgent}>· {agent.name}</span>
          </span>
          {agent.elapsed ? <span className={styles.liveClock}>{agent.elapsed}</span> : null}
        </span>
      ) : null}
      {agent?.status === "running" && (agent.activity || agent.of) ? (
        <span className={styles.liveStep}>
          <span className={styles.mono}>
            {[agent.activity, agent.of ? `${agent.step ?? 0} of ${agent.of}` : undefined].filter(Boolean).join(" · ")}
          </span>
          {agent.of ? (
            <Progress
              size="sm"
              value={Math.round(((agent.step ?? 0) / agent.of) * 100)}
              ariaLabel={`${agent.name}: ${agent.step ?? 0} of ${agent.of}`}
            />
          ) : null}
        </span>
      ) : null}
      {agent?.status === "failed" && agent.activity ? <span className={styles.liveReason}>{agent.activity}</span> : null}
      {agent?.status === "done" && agent.result ? <span className={styles.mono}>{agent.result}</span> : null}
      {handoff ? (
        <span className={styles.handoff}>
          <span className={styles.handoffLine}>
            <Bot size={12} strokeWidth={ICON_STROKE} className={styles.liveIcon} aria-hidden="true" />
            <span className={styles.handoffName}>{handoff.from}</span>
            <ArrowRight size={12} strokeWidth={ICON_STROKE} className={styles.liveIcon} aria-label="to" role="img" />
            <span className={styles.handoffName}>{handoff.to}</span>
          </span>
          {handoff.note ? <span className={styles.handoffNote}>{handoff.note}</span> : null}
        </span>
      ) : null}
    </>
  );
}

/**
 * The card's interactive slot: a waiting agent's ApprovalCard callout, or a failed agent's Retry.
 * TaskBoard keeps it above the card's click area, never inside the card's button.
 */
export function cardBody(
  task: WorkBoardTask,
  handlers: {
    onApproveTask?: (taskId: string) => void;
    onDenyTask?: (taskId: string) => void;
    onRetryTask?: (taskId: string) => void;
  },
): ReactNode {
  const { agent, approval } = task;
  if (agent?.status === "waiting" && approval) {
    return (
      <ApprovalCard
        variant="callout"
        title={approval.title}
        risk={approval.risk}
        action={{ kind: "command", command: approval.command }}
        onApprove={handlers.onApproveTask ? () => handlers.onApproveTask?.(task.id) : undefined}
        onDeny={handlers.onDenyTask ? () => handlers.onDenyTask?.(task.id) : undefined}
      />
    );
  }
  if (agent?.status === "failed" && handlers.onRetryTask) {
    return (
      <span className={styles.liveActions}>
        <Button size="sm" appearance="outline" mode="neutral" iconStart={RotateCw} onClick={() => handlers.onRetryTask?.(task.id)}>
          {agent.step !== undefined ? `Retry from ${agent.step}` : "Retry"}
        </Button>
      </span>
    );
  }
  return undefined;
}
