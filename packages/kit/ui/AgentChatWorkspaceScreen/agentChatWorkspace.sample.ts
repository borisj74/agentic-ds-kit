import type { AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import type { ChatMessage, ChatStep } from "../Chat/Chat.types";
import type {
  AgentChatWorkspaceApproval,
  AgentChatWorkspaceContext,
  AgentChatWorkspaceConversation,
  AgentChatWorkspacePlan,
  AgentChatWorkspaceUser,
  AgentChatWorkspaceWorkspace,
} from "./AgentChatWorkspaceScreen.types";

export const SAMPLE_CHAT_WORKSPACE: AgentChatWorkspaceWorkspace = { name: "Northwind" };

export const SAMPLE_CHAT_USER: AgentChatWorkspaceUser = { name: "Alex Morgan", email: "alex@northwind.example" };

const COLLECTIONS = { name: "Collections agent", initials: "CA" };

/** Example chats: the Acme one first, waiting on your OK for its plan, one unread, the rest read. */
export const SAMPLE_CONVERSATIONS: AgentChatWorkspaceConversation[] = [
  {
    id: "acme",
    title: "Acme Logistics · overdue invoices",
    agent: COLLECTIONS,
    preview: "Drafted a 5-step plan for 12 overdue invoices",
    lastActivity: "2m",
    needsApproval: true,
  },
  {
    id: "brightline",
    title: "Brightline Foods · payment plan",
    agent: COLLECTIONS,
    preview: "Proposed 3 instalments of $4,200",
    lastActivity: "18m",
    unread: 2,
  },
  {
    id: "harbor",
    title: "Harbor Freight · disputed INV-2207",
    agent: { name: "Disputes agent", initials: "DA" },
    preview: "Waiting on proof of delivery from the carrier",
    lastActivity: "1h",
  },
  {
    id: "dunning",
    title: "Q4 dunning cadence",
    agent: { name: "Dunning agent", initials: "DU" },
    preview: "Moved the day-7 reminder to day 5",
    lastActivity: "Yesterday",
  },
  {
    id: "vela",
    title: "Vela Retail · failed card",
    agent: { name: "Payments agent", initials: "PA" },
    preview: "Retried the card on file. It went through.",
    lastActivity: "Mon",
  },
];

/** The Acme chat with the Approval badge on its row, for the waiting states. */
export const SAMPLE_CONVERSATIONS_WAITING: AgentChatWorkspaceConversation[] = SAMPLE_CONVERSATIONS.map((chat) =>
  chat.id === "acme" ? { ...chat, needsApproval: true, preview: "Send 12 reminder emails?" } : chat,
);

export const SAMPLE_PLAN_STEPS: AgentPlanStep[] = [
  {
    id: "s1",
    label: "Check payment history and open disputes",
    tool: "crm.lookup",
    target: "Acme Logistics",
    risk: "low",
    why: "A dispute changes what we say, so look first",
  },
  {
    id: "s2",
    label: "Draft one reminder per overdue invoice",
    tool: "email.draft",
    target: "ap@acmelogistics.example",
    risk: "low",
    why: "Each email names its invoice, amount and due date",
  },
  {
    id: "s3",
    label: "Send 12 reminder emails",
    tool: "email.send",
    target: "ap@acmelogistics.example",
    risk: "medium",
    needsApproval: true,
    why: "Emails reach the customer and can't be recalled",
  },
  {
    id: "s4",
    label: "Log the reminders in the CRM notes",
    tool: "crm.update_notes",
    target: "Acme Logistics",
    risk: "low",
    why: "The account owner sees what went out and when",
  },
  {
    id: "s5",
    label: "Create a call task for the 3 oldest invoices",
    tool: "tasks.create",
    target: "Owner: Alex Morgan",
    risk: "low",
    why: "Over 40 days late needs a person on the phone",
  },
];

export const SAMPLE_PLAN: AgentChatWorkspacePlan = {
  title: "Collect Acme's 12 overdue invoices",
  steps: SAMPLE_PLAN_STEPS,
  status: "draft",
  footerNote: "Step 3 emails Acme's AP team. You can't recall them.",
};

export const SAMPLE_APPROVAL: AgentChatWorkspaceApproval = {
  title: "Send 12 reminder emails?",
  description: "To Acme Logistics accounts payable, one email per overdue invoice.",
  risk: "medium",
  facts: [
    { label: "Will do", value: "Email ap@acmelogistics.example about 12 invoices, $48,210.00 in all" },
    { label: "Why medium", value: "The emails reach the customer and can't be recalled" },
  ],
  action: {
    kind: "command",
    command: "email.send --template overdue-reminder --to ap@acmelogistics.example --invoices INV-2041..INV-2188",
    note: "12 emails · oldest first",
    target: "Northwind · Collections",
  },
  status: "pending",
};

export const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    role: "user",
    content: "Acme Logistics has a pile of invoices past due. What should we do before month end?",
    timestamp: "09:12",
  },
  {
    id: "m2",
    role: "assistant",
    content:
      "Acme owes $48,210 across 12 invoices. The oldest, INV-2041, is 47 days late. They paid on time until August and have no open disputes, so this looks like an AP backlog, not a disagreement. The numbers are in the case file on the right.",
    timestamp: "09:13",
  },
  {
    id: "m3",
    role: "assistant",
    content: "I drafted a plan: remind their AP team about each invoice, log it, then set up a call for the 3 oldest. Here it is. Step 3 sends emails, so it waits for your OK.",
    timestamp: "09:13",
  },
];

/** After Approve plan: the agent is at the send step and asks first. */
export const SAMPLE_MESSAGES_WAITING: ChatMessage[] = [
  ...SAMPLE_MESSAGES,
  { id: "m4", role: "user", content: "Looks right. Go ahead.", timestamp: "09:14" },
  {
    id: "m5",
    role: "assistant",
    content: "History checked, no disputes. The 12 drafts are ready. Sending them needs your OK, since they go straight to the customer.",
    timestamp: "09:15",
  },
];

export const SAMPLE_MESSAGES_APPROVED: ChatMessage[] = [
  ...SAMPLE_MESSAGES_WAITING,
  {
    id: "m6",
    role: "assistant",
    content: "Sent all 12 reminders to ap@acmelogistics.example. Logging them in the CRM now, then the call task.",
    timestamp: "09:16",
  },
];

export const SAMPLE_MESSAGES_ERROR: ChatMessage[] = [
  ...SAMPLE_MESSAGES_APPROVED,
  {
    id: "m7",
    role: "assistant",
    content: "I couldn't write the CRM notes: the CRM didn't answer. The emails went out; only the log is missing. Retry the step or skip it.",
    timestamp: "09:17",
  },
];

/** A question the agent is still working on. */
export const SAMPLE_MESSAGES_THINKING: ChatMessage[] = [SAMPLE_MESSAGES[0]];

export const SAMPLE_THINKING_STEPS: ChatStep[] = [
  { label: "Reading Acme's open invoices", status: "done", durationMs: 1200 },
  { label: "Checking payment history and disputes", status: "active" },
  { label: "Drafting a plan", status: "pending" },
];

const INVOICE_ROWS: [string, string, string, number][] = [
  ["INV-2041", "Oct 14", "$6,400.00", 47],
  ["INV-2056", "Oct 18", "$5,120.00", 43],
  ["INV-2063", "Oct 21", "$4,980.00", 40],
  ["INV-2079", "Oct 25", "$4,450.00", 36],
  ["INV-2088", "Oct 28", "$4,300.00", 33],
  ["INV-2102", "Nov 1", "$3,960.00", 29],
  ["INV-2117", "Nov 5", "$3,875.00", 25],
  ["INV-2129", "Nov 8", "$3,600.00", 22],
  ["INV-2140", "Nov 12", "$3,240.00", 18],
  ["INV-2156", "Nov 16", "$3,105.00", 14],
  ["INV-2171", "Nov 21", "$2,890.00", 9],
  ["INV-2188", "Nov 27", "$2,290.00", 3],
];

export const SAMPLE_CONTEXT: AgentChatWorkspaceContext = {
  name: "Acme Logistics",
  customer: [
    { label: "AP contact", value: "ap@acmelogistics.example" },
    { label: "Terms · owner", value: "Net 30 · Alex Morgan" },
  ],
  invoices: INVOICE_ROWS.map(([number, due, amount, daysOverdue]) => ({
    id: number.toLowerCase(),
    number,
    due,
    amount,
    status: "overdue",
    daysOverdue,
  })),
  /* The 12 invoices sum to the balance: the oldest three $16,500.00, the other nine $31,710.00. */
  balance: "$48,210.00",
  restAmount: "$31,710.00",
  paymentHistory: {
    summary: "Paid on time until August",
    note: "Last payment Aug 28 · no open disputes",
    months: ["paid", "paid", "paid", "paid", "paid", "paid", "paid", "paid", "late", "late", "late", "upcoming"],
  },
};
