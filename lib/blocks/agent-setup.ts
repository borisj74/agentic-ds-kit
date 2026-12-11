import contract from "../../packages/kit/contracts/agentsetup.json";
import type { BlockDoc } from "./types";

export const agentSetupDoc: BlockDoc = {
  slug: "agent-setup",
  label: "Agent setup",
  name: "AgentSetup",
  contract,
  lead: "Set up a new agent in one plain sentence, see what it would have done last month, and turn it on only when the dry run passes.",
  details:
    "The sentence's fields are sm kit controls, so every change goes back through onFieldChange and you can run the dry run again. The dry run lists what the agent would have sent, asked you, paused or skipped, by day; a row opens in place to the email it would send. A failed check shows a warning above the list. The setup list keeps its done tasks in view, with Turn on agent under them.",
  usage: `import { AgentSetup } from "agentic-ds-kit";

export function NewAgentPage({ agent, dryRun, tasks }) {
  return (
    <main className="layout-content">
      <AgentSetup
        title={agent.name}
        badge="Draft"
        description={agent.origin}
        sentence={agent.sentence}       // words and { kind, id, ariaLabel, value } fields
        limits={agent.limits}
        onFieldChange={(id, value) => update(agent.id, id, value)}
        moreSettings={<AgentSettings agent={agent} />}
        moreSettingsSummary="reply-to billing@ · quiet 18:00-08:00"
        dryRun={dryRun}                 // { period, counts, actions, checks }
        onRunDryRun={() => rehearse(agent.id)}
        tasks={tasks}
        onTurnOn={() => turnOn(agent.id)}
        turnOnNote="You can pause it any time from Agents."
      />
    </main>
  );
}`,
};
