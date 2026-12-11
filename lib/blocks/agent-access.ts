import contract from "../../packages/kit/contracts/agentaccess.json";
import type { BlockDoc } from "./types";

export const agentAccessDoc: BlockDoc = {
  slug: "agent-access",
  label: "Agent access",
  name: "AgentAccess",
  contract,
  lead: "What one agent can reach and do in each system, in plain words, with its limits editable in place and saved together.",
  details:
    "Each system is one row: what it is, how far the agent may go (Read, Draft or Act) and what that means in plain words. A row opens in place to its rules as a sentence of sm kit fields; a field that differs from the last save gets a small primary dot, and the save card at the foot says what is unsaved in words. This week and Access history sit beside the ledger, and stack under it on narrow screens.",
  usage: `import { AgentAccess } from "agentic-ds-kit";

export function AgentAccessPage({ agent, systems, activity, history }) {
  return (
    <main className="layout-content">
      <AgentAccess
        name={agent.name}
        badge="Active"
        headline={["Can move up to ", { mono: "$2,000" }, " a day. Asks before anything bigger."]}
        meta={agent.meta}
        onRevokeAll={() => confirmRevokeAll(agent.id)}
        onAddConnection={() => openConnect(agent.id)}
        systems={systems}             // rows; rules are words and { kind, id, ariaLabel, value, changed? } fields
        onScopeChange={(id, scope) => setScope(id, scope)}
        onFieldChange={(id, field, value) => setField(id, field, value)}
        onRevoke={(id) => confirmRevoke(id)}
        activity={activity}
        activityMeta="18 actions · 1 blocked"
        history={history}
        unsavedDetail="Stripe: refunds up to $300 each (was $250)"
        savedAt="02 Dec by Priya Shah"
        onSave={save}
        onDiscard={discard}
      />
    </main>
  );
}`,
};
