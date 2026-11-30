import { createStory } from "../shared/story";
import { evalCompareSample } from "./evalCompare.sample";
import type { EvalComparePageState, EvalCompareScreenProps } from "./EvalCompareScreen.types";

/** The page state frames: the sample stages, loading, empty and error. */
function frame(state: EvalComparePageState): Partial<EvalCompareScreenProps> {
  if (state === "running") return evalCompareSample("running");
  if (state === "regression") return evalCompareSample("regression");
  if (state === "promoted") return evalCompareSample("promoted");
  if (state === "loading") return { ...evalCompareSample("results"), loading: true };
  if (state === "empty") return { ...evalCompareSample("results"), empty: true };
  if (state === "error") return { ...evalCompareSample("results"), error: { message: "Couldn't load this eval run.", reference: "EVAL-7F3A-0412" } };
  return evalCompareSample("results");
}

/**
 * The eval story: A and B run on the 50 invoices while the comparison strip ticks, the run ends with
 * one regression and the table opens on it, the regression is reviewed and the decision docks, then
 * B is promoted and goes live. Same timings as the IncidentTimeline story: beats 2s apart, the
 * docked decision holds 3.5s.
 */
export const EVAL_COMPARE_STORY = createStory<EvalCompareScreenProps, EvalComparePageState>(
  [
    { id: "running-start", after: 0, props: evalCompareSample("running-start") },
    { id: "running-half", after: 2000, props: evalCompareSample("running") },
    { id: "regression-found", after: 2000, props: evalCompareSample("regression") },
    { id: "regression-reviewed", after: 2000, props: evalCompareSample("results") },
    { id: "promoted", after: 3500, props: evalCompareSample("promoted") },
  ],
  frame,
);
