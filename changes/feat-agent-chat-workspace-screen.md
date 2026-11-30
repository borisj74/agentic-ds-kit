### Added

- **AgentChatWorkspaceScreen.** A new screen where an operator chats with an agent that plans, acts and asks before it acts. It has the shared app nav (Chats; in a Drawer below `--grid-breakpoint-md`) and a PageHeader with the chat, then three framed panels. The chat list and the context are the same width (`--layout-auto-min`), so the thread sits centred:
  - **Chat list:** New chat, a search Input, an All / Unread / Approvals SegmentedControl, and a ListView. Each row shows the agent's Avatar, the chat, the last activity and line, and one Badge in words: Approval, or "n new".
  - **Thread:** Chat (embedded) with the plan as a plan part in the agent's latest answer. It folds after 3 steps and keeps Approve plan (and Deny, with `onDenyPlan`) in view, and a "Plan waiting for approval" chip appears above the composer when the plan scrolls away. A dock over the thread holds a danger Alert for a failed step and the ApprovalCard. When the whole card won't fit above a short thread minimum, or below `--grid-breakpoint-md`, the dock shows a warning Alert with Review instead, and Review opens the card in a bottom Drawer. While the plan or the card waits, Approve plan or Approve is the one solid primary and Send goes soft. Approve opens a success Toast.
  - **Context:** Tabs for Customer (ListView rows), Invoices (ListView rows with the amount and an Overdue Badge) and Run log (an AgentTrail that follows the plan).

  Below `--grid-breakpoint-lg` the chat list opens in a left Drawer. Below `--grid-breakpoint-md` the context opens in a right Drawer. Props: `conversations`, `selectedConversationId`, `onSelectConversation`, `messages`, `plan`, `approval`, `context`, `contextTab`, `onContextTabChange`, `thinking`, `thinkingSteps`, `error`, `onSend`, `onStop`, `onNewChat`, `onAcceptPlan`, `onApprove`, `onDeny`, `onRetryStep`, `onSkipStep`, `onStopPlan`, `onDenyPlan`, `workspace`, `user`, `onNavigate`, `loading`, `empty`, `className`. Docs at `/screens/agent-chat-workspace` with these states: Default, Loading, No chats yet, Thinking, Awaiting approval, Approved and Error.

### Changed

- **Screen docs: the thinking, awaiting-approval, approved and error states.** A screen contract's `states.page` may list them, and the docs preview offers them.
