### Added

- **AgentChatWorkspaceScreen.** A new screen where an operator chats with an agent that plans, acts and asks before it acts. It has the shared app nav (Chats; in a Drawer below `--grid-breakpoint-md`) and a PageHeader with the chat, then three framed panels:
  - **Chat list:** New chat, a search Input, an All / Unread / Approvals SegmentedControl, and a ListView. Each row shows the agent's Avatar, the chat, the last activity and line, and one Badge in words: Needs approval, or "n new".
  - **Thread:** a decision dock over Chat (embedded). The dock holds a danger Alert for a failed step, the ApprovalCard and the AgentPlan. Its height is capped and it scrolls on its own, so the composer never leaves the screen. While the dock waits, its Accept plan or Approve is the one solid primary and Send goes soft. Approve opens a success Toast.
  - **Context:** Tabs for Customer (ListView rows), Invoices (ListView rows with the amount and an Overdue Badge) and Run log (an AgentTrail that follows the plan).

  Below `--grid-breakpoint-lg` the chat list opens in a left Drawer. Below `--grid-breakpoint-md` the context opens in a right Drawer. Props: `conversations`, `selectedConversationId`, `onSelectConversation`, `messages`, `plan`, `approval`, `context`, `contextTab`, `onContextTabChange`, `thinking`, `thinkingSteps`, `error`, `onSend`, `onStop`, `onNewChat`, `onAcceptPlan`, `onApprove`, `onDeny`, `onRetryStep`, `onSkipStep`, `onStopPlan`, `workspace`, `user`, `onNavigate`, `loading`, `empty`, `className`. Docs at `/screens/agent-chat-workspace` with these states: Default, Loading, No chats yet, Thinking, Awaiting approval, Approved and Error.

### Changed

- **Screen docs: the thinking, awaiting-approval, approved and error states.** A screen contract's `states.page` may list them, and the docs preview offers them.
