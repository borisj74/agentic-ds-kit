"use client";

import { useEffect, useState } from "react";
import {
  AgentChatWorkspaceScreen,
  type AgentChatWorkspaceApproval,
  type AgentChatWorkspacePlan,
  type AgentChatWorkspaceScreenProps,
} from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";
import {
  SAMPLE_APPROVAL,
  SAMPLE_CONVERSATIONS_WAITING,
  SAMPLE_MESSAGES,
  SAMPLE_MESSAGES_APPROVED,
  SAMPLE_MESSAGES_ERROR,
  SAMPLE_MESSAGES_THINKING,
  SAMPLE_MESSAGES_WAITING,
  SAMPLE_PLAN,
  SAMPLE_PLAN_STEPS,
  SAMPLE_THINKING_STEPS,
} from "../../../packages/kit/ui/AgentChatWorkspaceScreen/agentChatWorkspace.sample";

const RUNNING: AgentChatWorkspacePlan = { ...SAMPLE_PLAN, status: "running", currentStepId: "s3", footerNote: "accepted 09:14" };
const FAILED: AgentChatWorkspacePlan = {
  ...SAMPLE_PLAN,
  status: "failed",
  currentStepId: "s4",
  footerNote: "3 of 5 · 2m 51s",
  steps: SAMPLE_PLAN_STEPS.map((step) => (step.id === "s4" ? { ...step, error: "CRM returned 503 Service Unavailable · 3 tries" } : step)),
};
const APPROVED: AgentChatWorkspaceApproval = { ...SAMPLE_APPROVAL, status: "approved", resolvedBy: "you", resolvedAt: "09:16" };

type Frame = Partial<AgentChatWorkspaceScreenProps>;

const WAITING: Frame = { conversations: SAMPLE_CONVERSATIONS_WAITING, messages: SAMPLE_MESSAGES_WAITING, plan: RUNNING, approval: SAMPLE_APPROVAL };

/** The sample props for one page state. */
function frame(state: ScreenState): Frame {
  switch (state) {
    case "loading":
      return { loading: true };
    case "empty":
      return { empty: true };
    case "thinking":
      return { messages: SAMPLE_MESSAGES_THINKING, thinking: true, thinkingSteps: SAMPLE_THINKING_STEPS };
    case "awaiting-approval":
      return WAITING;
    case "approved":
      return { messages: SAMPLE_MESSAGES_APPROVED, plan: { ...RUNNING, currentStepId: "s5" }, approval: APPROVED };
    case "error":
      return {
        messages: SAMPLE_MESSAGES_ERROR,
        plan: FAILED,
        approval: APPROVED,
        error: { title: "Couldn't log the reminders in the CRM", description: "The 12 emails went out. Step 4 stopped after 3 tries: the CRM didn't answer." },
      };
    default:
      return { messages: SAMPLE_MESSAGES, plan: SAMPLE_PLAN };
  }
}

/**
 * The live Agent chat workspace with its Acme Logistics sample, in one of its page states. Approved
 * mounts with the OK still pending and approves it right after, so the screen's own Approve Toast opens.
 */
export function AgentChatWorkspaceDemo({ state }: { state: ScreenState }) {
  const [approving, setApproving] = useState(state === "approved");
  useEffect(() => {
    if (!approving) return;
    const timer = window.setTimeout(() => setApproving(false), 0);
    return () => window.clearTimeout(timer);
  }, [approving]);
  return (
    <AgentChatWorkspaceScreen
      user={DEMO_USER}
      {...(approving ? { ...frame(state), approval: SAMPLE_APPROVAL } : frame(state))}
      onSend={() => undefined}
      onStop={() => undefined}
      onNewChat={() => undefined}
      onAcceptPlan={() => undefined}
      onApprove={() => undefined}
      onDeny={() => undefined}
      onRetryStep={() => undefined}
      onSkipStep={() => undefined}
      onStopPlan={() => undefined}
      onDenyPlan={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
