import contract from "../../packages/kit/contracts/rundetail.json";
import type { BlockDoc } from "./types";

export const runDetailDoc: BlockDoc = {
  slug: "run-detail",
  label: "Run detail",
  name: "RunDetail",
  contract,
  lead: "One agent run read as a log: the decision on top, then every step, each opening its tool call in place.",
  details:
    "The pending approval leads and stays put while you open steps. Under it, the run's clock, cost so far and status, then the steps: pick one and its tool call opens in place. A failed step whose retry passed (retryOf) reads as one recovered step. Beside them sit who started whom and the Ask panel, where you ask or steer the agent. For one agent, leave agents out. calls=\"selected\" keeps the full monitor with its step strip over one tool call; calls=\"all\" with a trace gives the run detail screen: a one-row bar, the trail and trace, and every call.",
  usage: `import { RunDetail } from "agentic-ds-kit";

export function RunPage({ run, steps, tree }) {
  return (
    <main className="layout-content">
      <RunDetail
        run={run}                // { name, status, elapsed?, cost?, pendingAction?, … }
        steps={steps}            // AgentMonitor steps + agentId, label?, args?, result?, error?, retryOf?
        agents={tree}            // optional: AgentTree root, who started whom
        // calls="inline" (default) opens a step's call in place; "selected" or "all" for the other layouts
        onApprove={() => approve(run.id)}
        onDeny={() => deny(run.id)}
        onPause={() => pause(run.id)}
        onResume={() => resume(run.id)}
        onCancel={() => cancel(run.id)}
        onStop={() => stop(run.id)}  // running: Stop run, confirmed once
        onRetry={(stepId) => retry(run.id, stepId)}
        messages={messages}      // Ask panel: Chat messages
        onSend={(text) => askOrSteer(run.id, text)}
      />
    </main>
  );
}`,
};
