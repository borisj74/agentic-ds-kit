import type { ComponentPropsWithoutRef, Ref } from "react";
import type { CardAction } from "../Card/Card.types";
import type { ChatMessage, ChatProps, ChatStep } from "../Chat/Chat.types";

/** One reason the answer splits into. Drawn as a kit BarList row; `meta` is its muted second line. */
export interface AskDataRow {
  label: string;
  value: number;
  /** Muted line under the label, like "22 notes". */
  meta?: string;
}

/** The check under the rows: do the rows add up to the figure? */
export interface AskDataTotal {
  /** Words for the check, like "4 reasons add up to the total". */
  label: string;
  /** The total the rows should add up to. */
  value: number;
  /** Words when they do not add up. Left out, `label` is kept and the icon turns to a warning. */
  mismatchLabel?: string;
}

/** The query the answer ran, shown as a kit CodeSnippet with Copy. */
export interface AskDataQuery {
  code: string;
  /** Header caption, like "Query". */
  title?: string;
  /** Header label only, like "SQL". */
  language?: string;
}

/** How the answer was worked out: a sentence, the filters as kit Tags and the query. */
export interface AskDataMethod {
  /** Small heading, like "How this was worked out". */
  heading: string;
  /** One or two sentences. Text in `backticks` shows as inline code, like a table name. */
  text?: string;
  /** Caption before the filter Tags, like "Filters". */
  filtersLabel?: string;
  filters?: string[];
  query?: AskDataQuery;
}

/** The answer Card inside the assistant message. */
export interface AskDataAnswer {
  /** Card eyebrow, like "Answer". */
  eyebrow?: string;
  /** Card title, like "Credits issued in November, by reason". */
  title: string;
  /** Card meta on the right, like "09:14". */
  meta?: string;
  /** The answer in one figure, like "$18,420". */
  figure: string;
  /** Muted line beside the figure, like "61 credit notes · up 32% from $13,950 in October". */
  figureNote?: string;
  /** The rows behind the figure, largest first. */
  rows: AskDataRow[];
  /** Names the BarList for screen readers. Defaults to the card title. */
  rowsLabel?: string;
  /** Formats row values and the total, like a currency. */
  valueFormatter?: (value: number) => string;
  total?: AskDataTotal;
  method?: AskDataMethod;
  /** Grey line naming where the data comes from, like "Stripe · synced 09:12 · 61 of 61 notes read". */
  source?: string;
  /** Up to two footer Buttons (kit Card actions): at most one solid primary, like Save to board. */
  actions?: CardAction[];
  /** Footer Ask, like "Ask a follow-up". Shown with onAsk. */
  askLabel?: string;
  onAsk?: () => void;
}

type AskDataChatKeys =
  | "status"
  | "menuItems"
  | "menuLabel"
  | "onClose"
  | "closeLabel"
  | "context"
  | "placeholder"
  | "onSend"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "isThinking"
  | "onStop"
  | "radius";

export interface AskDataProps
  extends Pick<ChatProps, AskDataChatKeys>,
    Omit<ComponentPropsWithoutRef<"section">, "children" | "title" | "onChange" | AskDataChatKeys> {
  /** Chat title, like "Ask billing data". Names the section. */
  title: string;
  /** Earlier messages in the thread, before the question. */
  history?: ChatMessage[];
  /** What the user asked. */
  question: { content: string; timestamp?: string };
  /** The steps behind the answer, collapsed into one "4 steps · 3.2s" row. */
  steps?: ChatStep[];
  /** The answer's lead sentence, above the Card. */
  lead: string;
  answer: AskDataAnswer;
  ref?: Ref<HTMLElement>;
}
