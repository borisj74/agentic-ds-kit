"use client";

import { EvalCompareScreen, type EvalComparePageState } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import type { ScreenDemoLive } from ".";

/** The live Eval compare with its sample story: a page state still, or the story playing. Default is the results. */
export function EvalCompareDemo({ state, live }: { state: ScreenState; live?: ScreenDemoLive }) {
  return (
    <EvalCompareScreen
      key={live ? "live" : state}
      simulate={live ? "live" : (state as EvalComparePageState)}
      simulatePaused={live?.paused}
      onSimulateEnd={live?.onEnd}
      onRetry={() => undefined}
      onRunEval={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
