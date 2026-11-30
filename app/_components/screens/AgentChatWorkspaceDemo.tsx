"use client";

import { useEffect, useState } from "react";
import { AgentChatWorkspaceScreen, type AgentChatWorkspaceApproval, type AgentChatWorkspacePlan } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import {
  SAMPLE_APPROVAL,
  SAMPLE_CONVERSATIONS,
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

const RESOLVED: AgentChatWorkspaceApproval = { ...SAMPLE_APPROVAL, status: "approved", resolvedBy: "you", resolvedAt: "09:16" };

/** Approved: the OK lands after the page shows, so the Toast opens, then the plan moves on step by step. */
function ApprovedDemo() {
  const [approval, setApproval] = useState<AgentChatWorkspaceApproval>(SAMPLE_APPROVAL);
  const [step, setStep] = useState("s3");
  useEffect(() => {
    const approve = window.setTimeout(() => {
      setApproval({ ...SAMPLE_APPROVAL, status: "approved", resolvedBy: "you", resolvedAt: "just now" });
      setStep("s4");
    }, 300);
    const next = window.setTimeout(() => setStep("s5"), 3300);
    return () => {
      window.clearTimeout(approve);
      window.clearTimeout(next);
    };
  }, []);
  return (
    <AgentChatWorkspaceScreen
      conversations={SAMPLE_CONVERSATIONS}
      messages={approval.status === "approved" ? SAMPLE_MESSAGES_APPROVED : SAMPLE_MESSAGES_WAITING}
      plan={{ ...RUNNING, currentStepId: step }}
      approval={approval}
      onNavigate={() => undefined}
    />
  );
}

/** The live Agent chat workspace with its Acme Logistics sample, in one of its page states. */
export function AgentChatWorkspaceDemo({ state }: { state: ScreenState }) {
  if (state === "approved") return <ApprovedDemo key={state} />;
  const waiting = state === "awaiting-approval";
  return (
    <AgentChatWorkspaceScreen
      key={state}
      conversations={waiting ? SAMPLE_CONVERSATIONS_WAITING : SAMPLE_CONVERSATIONS}
      messages={
        state === "thinking"
          ? SAMPLE_MESSAGES_THINKING
          : waiting
            ? SAMPLE_MESSAGES_WAITING
            : state === "error"
              ? SAMPLE_MESSAGES_ERROR
              : SAMPLE_MESSAGES
      }
      plan={state === "thinking" ? undefined : waiting ? RUNNING : state === "error" ? FAILED : SAMPLE_PLAN}
      approval={waiting ? SAMPLE_APPROVAL : state === "error" ? RESOLVED : undefined}
      error={
        state === "error"
          ? { title: "Couldn't log the reminders in the CRM", description: "The 12 emails went out. Step 4 stopped after 3 tries: the CRM didn't answer." }
          : undefined
      }
      thinking={state === "thinking"}
      thinkingSteps={state === "thinking" ? SAMPLE_THINKING_STEPS : undefined}
      loading={state === "loading"}
      empty={state === "empty"}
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
