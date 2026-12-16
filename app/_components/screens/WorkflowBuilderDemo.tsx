"use client";

import { useState } from "react";
import { WorkflowBuilderScreen, type Workflow } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";
import {
  SAMPLE_WORKFLOW,
  SAMPLE_WORKFLOW_EMPTY,
  SAMPLE_WORKFLOW_NEEDS_SETUP,
  SAMPLE_WORKFLOW_TEST_RUN,
} from "../../../packages/kit/ui/WorkflowBuilderScreen/workflowBuilder.sample";

function start(state: ScreenState): Workflow {
  if (state === "empty") return SAMPLE_WORKFLOW_EMPTY;
  if (state === "needs-attention") return SAMPLE_WORKFLOW_NEEDS_SETUP;
  if (state === "live") return { ...SAMPLE_WORKFLOW, status: "live", savedLabel: "Nov 18" };
  return SAMPLE_WORKFLOW;
}

/** The live Workflow builder with the Northwind Failed payment recovery sample, in one of its page states. Needs setup shows the setup guide in the rail; Step selected opens the Dunning agent. */
export function WorkflowBuilderDemo({ state }: { state: ScreenState }) {
  const [workflow, setWorkflow] = useState<Workflow>(() => start(state));
  const [selected, setSelected] = useState<string | null>(state === "detail-open" ? "step_dunning" : null);
  return (
    <WorkflowBuilderScreen
      user={DEMO_USER}
      key={state}
      workflow={workflow}
      onChange={setWorkflow}
      selectedStepId={selected}
      onSelectStep={setSelected}
      testRun={state === "test-run" ? SAMPLE_WORKFLOW_TEST_RUN : undefined}
      loading={state === "loading"}
      readOnly={state === "live"}
      onPublish={() => undefined}
      onTestRun={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
