import type { ComponentPropsWithoutRef, Ref } from "react";
import type { SelectOption } from "../Select/Select.types";

/** A run of words, or words in mono (amounts, counts, ids), e.g. ["Can move up to ", { mono: "$2,000" }, " a day."]. */
export type AgentAccessText = string | (string | { mono: string })[];

/** How far an agent may go in one system: read only, draft for a person to send, or act on its own. */
export type AgentAccessScope = "read" | "draft" | "act";

/**
 * One sm kit field inside a rule sentence, named by its ariaLabel. `changed` marks a value that
 * differs from the last save: a primary dot beside the field and a hidden "Edited" for screen readers.
 */
export type AgentAccessField =
  | {
      kind: "currency";
      id: string;
      ariaLabel: string;
      value: number | null;
      currency?: string;
      min?: number;
      max?: number;
      changed?: boolean;
    }
  | { kind: "select"; id: string; ariaLabel: string; value: string; options: SelectOption[]; changed?: boolean };

/** A run of words, or one field. */
export type AgentAccessPart = string | AgentAccessField;

/** What a field hands back: number | null (currency) or string (select). */
export type AgentAccessFieldValue = number | string | null;

export interface AgentAccessSystem {
  id: string;
  /** System name, e.g. "Stripe". */
  name: string;
  /** Up to two letters for the tile. Left out, taken from the name. */
  initials?: string;
  /** Account, workspace or address in mono under the name, e.g. "northwind-billing". */
  account?: string;
  /** Connection state: a dot after the name, with the word for screen readers. Default connected. */
  status?: "connected" | "error";
  scope: AgentAccessScope;
  /** What the agent may do there, in plain words. */
  summary: AgentAccessText;
  /** The rules as sentences of words and sm fields, shown when the row opens. A row with rules opens. */
  rules?: AgentAccessPart[][];
  /** Today's use of the limit: a sm bar Meter and a line, e.g. "$180 of $2,000 today · limit set by …". */
  usage?: { value: number; label: AgentAccessText; meterLabel?: string };
}

export interface AgentAccessActivity {
  id: string;
  /** What it did, e.g. ["Refunded ", { mono: "$180.00" }, " on INV-2026-0098"]. */
  text: AgentAccessText;
  /** Muted second line, e.g. "Stripe · over the $250 limit · sent to Maya Chen". */
  detail?: string;
  /** Mono time on the right, e.g. "today 08:57", "Mon". */
  time: string;
  /** Blocked (danger Badge) or Waiting (warning Badge) above the text. */
  state?: "blocked" | "waiting";
}

export interface AgentAccessHistoryItem {
  id: string;
  /** What changed, e.g. "Refund limit $100 → $250". */
  text: string;
  /** Who did it: an Avatar and the start of the second line. */
  who: string;
  /** After the name on the second line, e.g. "Stripe". */
  detail?: string;
  /** e.g. "02 Dec". */
  date: string;
}

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AgentAccessOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AgentAccessProps extends Omit<ComponentPropsWithoutRef<"section">, AgentAccessOwnedKeys> {
  /** Agent name beside its initials tile, e.g. "Collections agent". */
  name: string;
  initials?: string;
  /** Success Badge after the name, e.g. "Active". */
  badge?: string;
  /** What it may do, as one plain-language line: the block's h2. */
  headline: AgentAccessText;
  /** Muted line under the headline, e.g. "4 systems · set up by Maya Chen on 12 Nov 2026". */
  meta?: string;
  /** Ghost danger "Revoke all access" in the head. */
  onRevokeAll?: () => void;
  revokeAllLabel?: string;
  /** Outline "Add connection" with a Plus in the head. */
  onAddConnection?: () => void;
  addConnectionLabel?: string;
  systemsTitle?: string;
  systems: AgentAccessSystem[];
  /** Placeholder and name of the search Input that filters systems by name and account. */
  searchLabel?: string;
  /** The row open on first render. Left out, the first row with rules. */
  defaultOpenId?: string;
  onScopeChange?: (systemId: string, scope: AgentAccessScope) => void;
  onFieldChange?: (systemId: string, fieldId: string, value: AgentAccessFieldValue) => void;
  /** Ghost danger Revoke inside an open row. */
  onRevoke?: (systemId: string) => void;
  activityTitle?: string;
  /** Muted count on the activity card, e.g. "18 actions · 1 blocked". */
  activityMeta?: string;
  activity?: AgentAccessActivity[];
  historyTitle?: string;
  history?: AgentAccessHistoryItem[];
  /** Unsaved change count. Left out, the fields marked changed are counted. The foot save card shows while it is above 0. */
  unsavedCount?: number;
  /** Muted line in the save card, e.g. "Stripe: refunds up to $300 each (was $250)". */
  unsavedDetail?: string;
  /** Pre-formatted, e.g. "02 Dec by Priya Shah": adds "last saved …" to the muted line. */
  savedAt?: string;
  /** Save changes, the view's one solid primary. */
  onSave?: () => void;
  /** Discard, outline neutral. */
  onDiscard?: () => void;
  saving?: boolean;
  saveLabel?: string;
  discardLabel?: string;
  loading?: boolean;
  ref?: Ref<HTMLElement>;
}
