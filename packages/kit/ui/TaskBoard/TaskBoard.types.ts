import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { AvatarKind, AvatarTone } from "../Avatar/Avatar.types";

export interface TaskBoardColumn {
  id: string;
  label: string;
  /** Card ids in order. */
  cardIds: string[];
}

export interface TaskBoardCard {
  id: string;
  title: string;
  /** Short labels, e.g. ["Billing"]. */
  tags?: string[];
  /** tone and kind go to the Avatar: e.g. tone "neutral" for people, kind "agent" for an AI agent. */
  assignee?: { name: string; initials?: string; avatarSrc?: string; tone?: AvatarTone; kind?: AvatarKind };
  /** Display date, e.g. "14 Nov". */
  dueOn?: string;
  /** A line under the title, e.g. an agent's status. With meta or body the card is an article whose title is the button. */
  meta?: ReactNode;
  /** An interactive slot under meta (buttons, an ApprovalCard callout). It sits above the card's click area. */
  body?: ReactNode;
  /** danger: a danger-line border, e.g. a failed run. Say it in words in meta too. */
  tone?: TaskBoardCardTone;
}

/** Card edge tone. Leave it out for the default border. */
export type TaskBoardCardTone = "danger";

/** scroll (default): columns stay side by side and scroll inside the board. stack: below 40rem of board width the columns stack full width. */
export type TaskBoardNarrow = "scroll" | "stack";

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type TaskBoardOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface TaskBoardProps extends Omit<ComponentPropsWithoutRef<"section">, TaskBoardOwnedKeys> {
  columns: TaskBoardColumn[];
  cards: TaskBoardCard[];
  /** Board name, e.g. "Billing Q4". */
  title: string;
  /** Muted note after the title, e.g. "example tasks". */
  note?: string;
  /** A card was dropped: by drag, or by keyboard (Space, arrows, Space). */
  onMove: (cardId: string, toColumnId: string, index: number) => void;
  /** "Add card" under a column. */
  onAdd?: (columnId: string) => void;
  onCardClick?: (cardId: string) => void;
  /** Header: New task (outline). */
  onNewTask?: () => void;
  /** Header: Filter (ghost). */
  onFilter?: () => void;
  /** Cards shown per column before "+ N more". Default: all. */
  maxCardsPerColumn?: number;
  /** When the board is narrow. Default "scroll". */
  narrow?: TaskBoardNarrow;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  ref?: Ref<HTMLElement>;
}
