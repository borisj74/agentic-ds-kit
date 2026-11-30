"use client";

import { AgentChatWorkspaceScreen, type AgentChatWorkspacePageState } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import type { ScreenDemoLive } from "../storyChannel";

/** The live Agent chat workspace with its Acme Logistics sample: a page state still, or the story playing. */
export function AgentChatWorkspaceDemo({ state, live }: { state: ScreenState; live?: ScreenDemoLive }) {
  return (
    <AgentChatWorkspaceScreen
      key={live ? "live" : state}
      simulate={live ? "live" : (state as AgentChatWorkspacePageState)}
      simulatePaused={live?.paused}
      onSimulateEnd={live?.onEnd}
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
