import type { ComponentPropsWithoutRef, Ref } from "react";

export type MicrographicScene =
  | "dot-matrix"
  | "token-spectrum"
  | "request-flow"
  | "agent-orbits"
  | "tool-latency"
  | "reply-stream"
  | "branch-merge"
  | "release-stamp"
  | "context-ring"
  | "token-heatmap"
  | "run-scope"
  | "agent-tree"
  | "cost-gauge"
  | "bar-rank"
  | "scatter-field"
  | "donut-split"
  | "run-lanes"
  | "tool-trace"
  | "run-log"
  | "eval-grid"
  | "diff-strip"
  | "checkpoints"
  | "variant-race"
  | "runs-and-cost"
  | "daily-usage"
  | "step-chain"
  | "index-rings"
  | "runs-this-month"
  | "invoice-sync"
  | "nightly-backup"
  | "support-queue"
  | "decision-tree"
  | "cited-answer"
  | "agent-fleet"
  | "verify-otp"
  | "risk-meter";

export type MicrographicTone = "auto" | "dark";

/** `ref`, `className` and other attributes land on the root `<figure>`. */
export interface MicrographicProps extends Omit<ComponentPropsWithoutRef<"figure">, "children" | "title"> {
  /** The drawing. Also sets the code in the header and the default copy. */
  scene: MicrographicScene;
  /** auto follows the page theme; dark is dark on any page. */
  tone?: MicrographicTone;
  /** Header title, shown in capitals. Defaults to the scene's own. */
  title?: string;
  /** Words for the live badge, e.g. "Live". Leave it out for no badge. */
  live?: string;
  /** Left footer text. Defaults to the scene's own. */
  metaStart?: string;
  /** Right footer text. Defaults to the scene's own. */
  metaEnd?: string;
  /** Holds the drawing still, e.g. from the app's own control. */
  paused?: boolean;
  className?: string;
  ref?: Ref<HTMLElement>;
}
