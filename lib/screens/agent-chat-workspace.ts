import contract from "../../packages/kit/contracts/screens/agent-chat-workspace.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const agentChatWorkspaceDoc: ScreenDoc = {
  slug: "agent-chat-workspace",
  label: "Agent chat workspace",
  name: "AgentChatWorkspaceScreen",
  contract: contract as ScreenContract,
  stateLabels: {
    empty: "No chats yet",
  },
  lead: "Chat with an agent that plans, acts and asks first, with your chats, the thread and the customer's case file beside it.",
  details:
    "Chat with an agent that plans, acts and asks first, on one page: your chats on the left with what needs approval, the thread in the middle with the plan under the agent's answer, and the customer's case file on the right: the overdue balance, how they have paid this year, the oldest invoices and who to contact, with the run log a tab away. The header says what waits for you, and the OK the agent asks for sits in a dock above the thread, which scrolls on its own so the composer stays in view. Approve plan or Approve is the one solid primary while it waits. Import it once and pass the chats, the thread, the plan, the approval and your callbacks; thinking, a failed step, loading, no chats yet and phones come with it.",
  usage: `import { AgentChatWorkspaceScreen } from "agentic-ds-kit";

export default function ChatsPage({ chats, chatId, thread, plan, approval, caseFile, busy, loading }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <AgentChatWorkspaceScreen
      conversations={chats}                     // { id, title, agent, preview?, lastActivity, unread?, needsApproval? }[]
      selectedConversationId={chatId}
      onSelectConversation={(id) => openChat(id)}
      messages={thread}                         // kit ChatMessage[]
      plan={plan}                               // { title, steps, status, currentStepId?, footerNote? }: plan part in the latest answer
      approval={approval}                       // { title, risk, action, facts?, status? }: ApprovalCard over the thread
      context={caseFile}                        // { name, customer, invoices, balance?, restAmount?, paymentHistory?, runLog? }
      thinking={busy}
      onSend={(text) => send(text)}
      onStop={() => stop()}
      onNewChat={() => newChat()}
      onAcceptPlan={() => acceptPlan()}
      onDenyPlan={() => denyPlan()}
      onApprove={() => approve()}
      onDeny={() => deny()}
      onRetryStep={(id) => retry(id)}
      onSkipStep={(id) => skip(id)}
      onNavigate={(to) => router.push(\`/\${to}\`)}
      loading={loading}
      workspace={{ name: "Northwind" }}
      user={{ name: "Alex Morgan", email: "alex@northwind.example" }}
    />
  );
}`,
};
