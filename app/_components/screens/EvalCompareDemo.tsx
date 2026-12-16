"use client";

import { useEffect, useState } from "react";
import { EvalCompareScreen, type EvalCompareScreenProps } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { evalCompareSample } from "../../../packages/kit/ui/EvalCompareScreen/evalCompare.sample";
import { DEMO_USER } from "./demoUser";

/** The sample props for one page state: the sample stages, loading, empty and error. Default is the results. */
function frame(state: ScreenState): Partial<EvalCompareScreenProps> {
  if (state === "running" || state === "regression" || state === "promoted") return evalCompareSample(state);
  const results = evalCompareSample("results");
  if (state === "loading") return { ...results, loading: true };
  if (state === "empty") return { ...results, empty: true };
  if (state === "error") return { ...results, error: { message: "Couldn't load this eval run.", reference: "EVAL-7F3A-0412" } };
  return results;
}

/**
 * The live Eval compare with its sample data, in one of its page states. Promoted mounts with A still
 * live and makes B live right after, so the screen's own "B is live" Toast opens.
 */
export function EvalCompareDemo({ state }: { state: ScreenState }) {
  const [promoting, setPromoting] = useState(state === "promoted");
  useEffect(() => {
    if (!promoting) return;
    const timer = window.setTimeout(() => setPromoting(false), 0);
    return () => window.clearTimeout(timer);
  }, [promoting]);
  return (
    <EvalCompareScreen
      user={DEMO_USER}
      {...(promoting ? frame("default") : frame(state))}
      onRetry={() => undefined}
      onRerun={() => undefined}
      onRunEval={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
