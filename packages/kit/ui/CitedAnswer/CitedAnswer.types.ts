import type { ComponentPropsWithoutRef, Ref } from "react";

export interface Citation {
  /** The mark number as written in the content, e.g. "1" for [1]. */
  id: string;
  title: string;
  href?: string;
  /** Where it came from, e.g. "docs.example.com/billing/rounding" or "repo · src/billing". */
  origin?: string;
  /** The passage the answer leans on. Shown in the citation's hover card and its source row. */
  snippet?: string;
  /** The exact words inside snippet that were cited; they are marked in the card and the row. */
  highlight?: string;
  /** Site icon URL. Without it, a square tile shows the site's first letter. */
  favicon?: string;
  /** The source could not be found: the mark reads "[n] missing" and the list opens on first render. */
  missing?: boolean;
  /** Why it is missing. */
  missingReason?: string;
}

/** Where the web search is: still searching, reading pages, or done (the trail folds to its summary). */
export type CitedAnswerTrailStatus = "searching" | "reading" | "done";

/** One search query in the trail. */
export interface CitedAnswerTrailQuery {
  id: string;
  /** The query as searched, e.g. "annual plan refund policy". */
  text: string;
  status: "pending" | "running" | "done";
}

/** One page the search read. Every read page is a real link. */
export interface CitedAnswerTrailSource {
  id: string;
  title: string;
  href: string;
  /** Site icon URL. Without it, a square tile shows the site's first letter. */
  favicon?: string;
}

/** How the answer was found: the queries searched, then the pages read. */
export interface CitedAnswerTrail {
  status: CitedAnswerTrailStatus;
  queries: CitedAnswerTrailQuery[];
  read: CitedAnswerTrailSource[];
}

/** Native article attributes the kit sets itself (or replaces with its own prop). */
type CitedAnswerOwnedKeys = "children" | "content";

/** `ref`, `className` and other native attributes land on the root `<article>`. */
export interface CitedAnswerProps extends Omit<ComponentPropsWithoutRef<"article">, CitedAnswerOwnedKeys> {
  /** The reply text. Marks like [1] become citation links. */
  content: string;
  citations: Citation[];
  /** Default "Assistant". */
  author?: string;
  /** e.g. "14:02" */
  time?: string;
  /** Sources list open (controlled). */
  openSources?: boolean;
  onOpenSourcesChange?: (open: boolean) => void;
  /** A mark was clicked; the source list opens and highlights it. */
  onCitationClick?: (id: string) => void;
  loading?: boolean;
  /** Loading line, e.g. "Reading 3 sources…". */
  loadingText?: string;
  error?: string;
  onRetry?: () => void;
  /** Shown when citations is []. Default "No sources. Check before you act on this."; "" hides it. */
  emptyText?: string;
  /** Web search trail above the answer: open while it runs, folded to "Searched 3 queries · Read 8 sources" when done. Left out, CitedAnswer is unchanged. */
  trail?: CitedAnswerTrail;
  ref?: Ref<HTMLElement>;
}
