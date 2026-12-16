import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { BadgeTone } from "../Badge/Badge.types";

/** What kind of thing happened. Drives the Type filter and the event's type Badge. */
export type ActivityEventType = "comment" | "change" | "run" | "member" | "billing";

/** Who did it: a person or an agent. Both show as a kit Avatar; agents add an Agent Badge. */
export interface ActivityActor {
  id: string;
  name: string;
  kind?: "person" | "agent";
  /** Avatar image. Initials show when it is missing. */
  src?: string;
  initials?: string;
}

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  actor: ActivityActor;
  /** The verb phrase, lower case: "commented on", "merged", "finished a run on". */
  verb: string;
  /** What it happened to: "Pricing page copy", "PR #482". */
  object: string;
  /** When, as epoch ms or an ISO string. */
  at: number | string;
  /** Optional second line: a comment excerpt, a run summary, an amount. */
  detail?: string;
  /** Optional outcome Badge, like Failed (danger) or Paid (success). It joins the sentence. */
  status?: { label: string; tone?: BadgeTone };
  /** Comments show Reply when onReply is set; set false to hide it on one event. */
  canReply?: boolean;
  /**
   * variant="digest": the event waits on someone, so it is pinned in the Needs you card. reason is
   * the line under the sentence (default: detail). action is the sm outline Button's label (default
   * Open); it calls onOpen with the event id.
   */
  needsYou?: { reason?: string; action?: string };
}

/** Controlled filter value. Empty arrays mean no filter on that axis. */
export interface ActivityFeedFilters {
  types: ActivityEventType[];
  /** Actor ids. */
  people: string[];
}

/** One step an agent took, for variant="agent". The row is a sentence, a meta line and a reason. */
export interface ActivityAgentEvent {
  id: string;
  /** A step. Leave it out; it tells a step from a marker row. */
  kind?: "step";
  /** When, as epoch ms or an ISO string. */
  at: number | string;
  /**
   * Who took the step. Shows as the Avatar marker on the rail. kind sets the marker: agent an info
   * circle, person a neutral circle, system a neutral square. Left out, the tint comes from the name.
   * The Avatar is hidden from screen readers, so meta says who it was in words.
   */
  actor: { id: string; name: string; initials?: string; kind?: "agent" | "person" | "system" };
  /** The step as one sentence: "Sent reminder for INV-1842 to Northwind". Text, or inline nodes (a mono id). */
  sentence: ReactNode;
  /** agent · app · task · who allowed it: "Collections agent · Gmail · Overdue follow-up · On its own". */
  meta: string;
  /** Why the agent did it, one plain line. */
  reason?: string;
  /** The step can still be undone until `until`: an sm Undo Button and a mono deadline. */
  undo?: { until: number | string; onUndo: () => void };
  /** undone: struck sentence and an Undone Badge. final: a Lock Badge Final. Pair either with note. */
  state?: "undone" | "final";
  /** With state: who undid it and what that changed, or what to do instead of undoing. */
  note?: string;
}

/**
 * A marker row for variant="agent": a point in time that splits the steps, like a phase (Detected,
 * Mitigated, Resolved). Shows its time, a Flag Badge with the label in its tone and a rule across
 * the row. Sorted by time with the steps; not counted as a step and never gets Open.
 */
export interface ActivityAgentMarker {
  id: string;
  kind: "marker";
  /** When, as epoch ms or an ISO string. */
  at: number | string;
  /** One or two words, like Mitigated. */
  label: string;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
}

/** One row of variant="agent": a step, or a marker. */
export type ActivityAgentItem = ActivityAgentEvent | ActivityAgentMarker;

/** feed: workspace activity with Avatars, Type and Person filters, Open and Reply. history: one record's
 *  events on a rail with a time column and a status word, like an invoice's history. agent: an agent's
 *  steps on the rail with Avatar markers, Undo, Undone and Final, and no built-in filters. digest: a
 *  handover, the events that need someone pinned in a Needs you card and the rest folded by person
 *  or agent. */
export type ActivityFeedVariant = "feed" | "history" | "agent" | "digest";

/** Root attributes the block sets itself. */
type ActivityFeedOwnedKeys = "children" | "aria-labelledby" | "title";

/** Props every variant shares. `ref`, `className` and other native attributes land on the root `<section>`. */
interface ActivityFeedBaseProps extends Omit<ComponentPropsWithoutRef<"section">, ActivityFeedOwnedKeys> {
  /** Controlled filters. */
  filters?: ActivityFeedFilters;
  /** Uncontrolled starting filters. */
  defaultFilters?: ActivityFeedFilters;
  onFiltersChange?: (filters: ActivityFeedFilters) => void;
  /** Open an event's object. Each event gets an Open button when set. */
  onOpen?: (eventId: string) => void;
  /** Reply to a comment event. Comment events get a Reply button when set. */
  onReply?: (eventId: string) => void;
  /** Fetch the next page. The Load more button shows when this is set and hasMore is true. */
  onLoadMore?: () => void;
  hasMore?: boolean;
  /** A page is loading: Skeleton rows (the whole feed when there are no events yet). */
  loading?: boolean;
  /** Clock for Today / Yesterday. Defaults to the time of render. */
  now?: number;
  /** BCP 47 locale for dates and times. Default en-GB. */
  locale?: string;
  /** IANA time zone for day groups and times. Default the viewer's own. */
  timeZone?: string;
  title?: string;
  /** Line under the title. Default: how many events show. */
  description?: string;
  /** Status words to filter on, like Created, Sent, Paid. Shows All plus one chip each (kit SegmentedControl, sm). */
  statusChips?: string[];
  /** Controlled chip: a status word, or null for All. Matches event.status.label. */
  statusChip?: string | null;
  onStatusChipChange?: (chip: string | null) => void;
  /** The events could not load: the reason, shown under "Couldn't load activity". */
  error?: string;
  /** Retry after an error. Shows the kit LoadError's Try again button. */
  onRetry?: () => void;
  /**
   * The start of what the events cover, as epoch ms or an ISO string. The count line reads
   * "Since Wed 18:00 · 10 events, 2 need you". It labels only: pass the events since then.
   */
  since?: number | string;
  ref?: Ref<HTMLElement>;
}

/** feed, history and digest: workspace or record events. */
export interface ActivityFeedEventProps extends ActivityFeedBaseProps {
  /** feed (default), history or digest. */
  variant?: "feed" | "history" | "digest";
  /** Loaded events, any order; the feed shows newest first, grouped by day. */
  events: ActivityEvent[];
  /**
   * history only: "oldest" lists days and events oldest first, so a record reads as a story from its
   * start. Default "newest".
   */
  order?: "newest" | "oldest";
  /**
   * history only: a step number in a ring on the rail in place of the dot, 1 for the oldest event, so
   * the rows can match numbers elsewhere on the page (a chart's markers). A danger or warning event's
   * ring takes its tone; the latest event's ring is filled brand (where things stand now). Default false.
   */
  numbered?: boolean;
}

/** agent: an agent's steps. Filters, status chips and Reply don't apply; the page supplies a FilterBar. */
export interface ActivityFeedAgentProps extends ActivityFeedBaseProps {
  variant: "agent";
  /** Loaded steps and markers, any order; shown newest first, grouped by day. */
  events: ActivityAgentItem[];
  /** Each step gets an sm ghost Open at the row end, named Open + the sentence. Markers don't. */
  onOpen?: (eventId: string) => void;
  /**
   * Steps that open in place, one at a time; the page owns the state. Left out (undefined): each step
   * keeps the sm ghost Open button. null: steps open in place and none is open; each step's Open is an
   * icon-only chevron toggle, still named Open + the sentence, with aria-expanded. { id, content }:
   * the step with that id is open, and content shows in a full-width row under its copy (the toggle's
   * aria-controls points at it). Each toggle calls onOpen(id); the page sets the next value.
   */
  expanded?: { id: string; content: ReactNode } | null;
}

export type ActivityFeedProps = ActivityFeedEventProps | ActivityFeedAgentProps;
