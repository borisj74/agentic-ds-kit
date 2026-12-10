/** A block contract's fields the docs use (packages/kit/contracts/<id>.json, "kind": "block"). */
export interface BlockContract {
  id: string;
  kind: string;
  /** Always "block" for a block contract. */
  level: string;
  category: string;
  summary: string;
  intent: string;
  useWhen: string[];
  doNotUseWhen: string[];
  contains: string[];
  layout?: string[];
  doNot: string[];
  snippet: string;
}

/** One block's docs page: its contract plus the page lead and a usage example. */
export interface BlockDoc {
  /** URL slug: /blocks/<slug>. */
  slug: string;
  /** Nav and page title, e.g. "Agent overview". */
  label: string;
  /** Code name, e.g. "AgentOverview". */
  name: string;
  contract: BlockContract;
  /** One or two sentences: what it is. */
  lead: string;
  /** The rest of what the page says about it, shown under Usage. */
  details?: string;
  usage: string;
  /** Desktop preview width in px, when the block's board is narrower than the 1440 default. */
  previewWidth?: number;
  /** Other variants, each shown lower on the page in its own frame (/frame/blocks/<slug>?example=<id>). */
  examples?: BlockExample[];
}

/** One variant example on a block page. */
export interface BlockExample {
  /** Passed to the block's demo as `example`. */
  id: string;
  title: string;
  about: string;
  code: string;
  /** Frame height in px; the frame scrolls past it. */
  height: number;
}
