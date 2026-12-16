import type { ComponentPropsWithoutRef, Ref } from "react";
import type { CommentAuthor, ThreadComment } from "../CommentThread/CommentThread.types";
import type { ApprovalCardRisk } from "../ApprovalCard/ApprovalCard.types";
import type { TaskBoardColumn } from "../TaskBoard/TaskBoard.types";

/** A board column; the column a task sits in is its status. Same shape as TaskBoard columns. */
export type WorkBoardColumn = TaskBoardColumn;

/** Someone a task can be assigned to, and a comment author. */
export type WorkBoardPerson = CommentAuthor;

/** Where an agent's run on a task stands. waiting means it waits on a person's OK (see `approval`). */
export type WorkBoardAgentStatus = "running" | "waiting" | "failed" | "done";

/** An AI agent working the task. The card shows one live line for it and a Bot Avatar. */
export interface WorkBoardAgent {
  /** e.g. "Tax checker". */
  name: string;
  status: WorkBoardAgentStatus;
  /**
   * running: the step it is on, e.g. "Checking rates" (mono, with "· step of of").
   * failed: what went wrong, e.g. "Payout file for 12 Nov is missing."
   */
  activity?: string;
  /** running: steps done so far, with `of` for the Progress bar. failed: the step Retry starts from. */
  step?: number;
  of?: number;
  /** Clock on the status line, e.g. "4:12". */
  elapsed?: string;
  /** done: the result in mono, e.g. "1,284 lines exported · 2 min". */
  result?: string;
}

/** What a waiting agent asks before it acts: shown as an ApprovalCard callout in the card. */
export interface WorkBoardApproval {
  /** The question, e.g. "Send reminder 1 to 214 customers?". */
  title: string;
  /** The exact command, shown in mono without a prompt. */
  command: string;
  risk?: ApprovalCardRisk;
}

/** A task passed from one owner to the next, e.g. an agent to a person, with a short note. */
export interface WorkBoardHandoff {
  from: string;
  to: string;
  note?: string;
}

/** A task: a TaskBoard card plus what its detail drawer shows. */
export interface WorkBoardTask {
  id: string;
  title: string;
  /** Longer copy for the drawer. */
  description?: string;
  /** Short labels, e.g. ["Billing"]. */
  tags?: string[];
  /** A `people` id, or none for unassigned. */
  assigneeId?: string;
  /** Display date, e.g. "14 Nov". */
  dueOn?: string;
  comments?: ThreadComment[];
  /** An agent on the task: a live status line and a Bot Avatar on the card. */
  agent?: WorkBoardAgent;
  /** agent.status "waiting": the OK it waits for, with Deny and Approve in the card. */
  approval?: WorkBoardApproval;
  /** A handoff box on the card: from → to, and a note. */
  handoff?: WorkBoardHandoff;
}

/** What the drawer's Fields change. */
export interface WorkBoardTaskPatch {
  assigneeId?: string | null;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type WorkBoardOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface WorkBoardProps extends Omit<ComponentPropsWithoutRef<"section">, WorkBoardOwnedKeys> {
  columns: WorkBoardColumn[];
  tasks: WorkBoardTask[];
  people: WorkBoardPerson[];
  /** The signed-in person: their comments get Edit and Delete. */
  currentUserId?: string;
  /** Block heading. Default "Work board". */
  title?: string;
  /** Board name on the TaskBoard, e.g. "Billing Q4". Default: `title`. */
  boardTitle?: string;
  /** Muted note on the board after its name. */
  note?: string;
  /** Controlled: the task whose drawer is open, or null. */
  openTaskId?: string | null;
  /** Uncontrolled starting drawer. Default none. */
  defaultOpenTaskId?: string | null;
  onOpenTaskChange?: (id: string | null) => void;
  /** A task moved: dragged or keyboard-moved on the board, or its Status changed in the drawer (to the end of that column). */
  onMove: (taskId: string, toColumnId: string, index: number) => void;
  /** The drawer's Assignee changed. */
  onUpdate?: (taskId: string, patch: WorkBoardTaskPatch) => void;
  /** A comment was posted on a task; `parentId` when it replies to one. */
  onComment?: (taskId: string, body: string, parentId?: string) => void;
  onEditComment?: (taskId: string, commentId: string, body: string) => void;
  onDeleteComment?: (taskId: string, commentId: string) => void;
  /** "Add card" under a column. */
  onAdd?: (columnId: string) => void;
  /** Header: New task. */
  onNewTask?: () => void;
  loading?: boolean;
  error?: string;
  /** Board-level: retry loading the board (with `error`). */
  onRetry?: () => void;
  /** A waiting card's Approve (or ⌘⏎ in its box). */
  onApproveTask?: (taskId: string) => void;
  /** A waiting card's Deny (or Escape in its box). */
  onDenyTask?: (taskId: string) => void;
  /** A failed card's Retry. Left out, the card shows no Retry. */
  onRetryTask?: (taskId: string) => void;
  ref?: Ref<HTMLElement>;
}
