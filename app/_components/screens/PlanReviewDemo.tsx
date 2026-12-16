"use client";

import { PlanReviewScreen, type PlanReviewScreenPlan } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";
import {
  SAMPLE_PLAN,
  SAMPLE_PLAN_STEPS,
  SAMPLE_PLAN_STEPS_HIGH_RISK,
} from "../../../packages/kit/ui/PlanReviewScreen/planReview.sample";

/** Edited: the changelog step removed and the tests moved ahead of the fix, not saved yet. */
const EDITED_STEPS = [SAMPLE_PLAN_STEPS[0], SAMPLE_PLAN_STEPS[2], SAMPLE_PLAN_STEPS[1], ...SAMPLE_PLAN_STEPS.slice(4)];

const PLANS: Partial<Record<ScreenState, PlanReviewScreenPlan>> = {
  "high-risk": { ...SAMPLE_PLAN, steps: SAMPLE_PLAN_STEPS_HIGH_RISK },
  "changes-requested": {
    ...SAMPLE_PLAN,
    decision: "changes-requested",
    decisionNote: "Sent to Planner · 14:05 · “Run the billing tests before you edit totals.ts, so we see them fail first.”",
  },
};

/** The live Plan review screen with its sample plan, in one of its page states. */
export function PlanReviewDemo({ state }: { state: ScreenState }) {
  return (
    <PlanReviewScreen
      user={DEMO_USER}
      key={state}
      plan={PLANS[state] ?? SAMPLE_PLAN}
      steps={state === "edited" ? EDITED_STEPS : undefined}
      loading={state === "loading"}
      empty={state === "empty"}
      onEditStep={() => undefined}
      onRemoveStep={() => undefined}
      onReorder={() => undefined}
      onAutonomyChange={() => undefined}
      onApprove={() => undefined}
      onReject={() => undefined}
      onRequestChanges={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
