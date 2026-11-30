import type { ChatMessage } from "../Chat/Chat.types";
import { createStory, streamSteps, type StoryBeatInput } from "../shared/story";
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
} from "./agentChatWorkspace.sample";
import type {
  AgentChatWorkspaceApproval,
  AgentChatWorkspacePageState,
  AgentChatWorkspacePlan,
  AgentChatWorkspaceScreenProps,
} from "./AgentChatWorkspaceScreen.types";

type Props = AgentChatWorkspaceScreenProps;

const RUNNING: AgentChatWorkspacePlan = { ...SAMPLE_PLAN, status: "running", currentStepId: "s3", footerNote: "accepted 09:14" };
const FAILED: AgentChatWorkspacePlan = {
  ...SAMPLE_PLAN,
  status: "failed",
  currentStepId: "s4",
  footerNote: "3 of 5 · 2m 51s",
  steps: SAMPLE_PLAN_STEPS.map((step) => (step.id === "s4" ? { ...step, error: "CRM returned 503 Service Unavailable · 3 tries" } : step)),
};
const APPROVED: AgentChatWorkspaceApproval = { ...SAMPLE_APPROVAL, status: "approved", resolvedBy: "you", resolvedAt: "just now" };

/** The page state frames, the same stills the docs showed before the story. */
function frame(state: AgentChatWorkspacePageState): Partial<Props> {
  switch (state) {
    case "loading":
      return { loading: true };
    case "empty":
      return { empty: true };
    case "thinking":
      return { messages: SAMPLE_MESSAGES_THINKING, thinking: true, thinkingSteps: SAMPLE_THINKING_STEPS };
    case "awaiting-approval":
      return { conversations: SAMPLE_CONVERSATIONS_WAITING, messages: SAMPLE_MESSAGES_WAITING, plan: RUNNING, approval: SAMPLE_APPROVAL };
    case "approved":
      return { messages: SAMPLE_MESSAGES_APPROVED, plan: { ...RUNNING, currentStepId: "s5" }, approval: { ...APPROVED, resolvedAt: "09:16" } };
    case "error":
      return {
        messages: SAMPLE_MESSAGES_ERROR,
        plan: FAILED,
        approval: { ...APPROVED, resolvedAt: "09:16" },
        error: { title: "Couldn't log the reminders in the CRM", description: "The 12 emails went out. Step 4 stopped after 3 tries: the CRM didn't answer." },
      };
    default:
      return { messages: SAMPLE_MESSAGES, plan: SAMPLE_PLAN };
  }
}

const [ASK, ANSWER, PLAN_NOTE] = SAMPLE_MESSAGES;

/** Per word while a message streams in. */
const STREAM_MS = 70;

/** One message arriving a word at a time, then settling. */
function stream(id: string, before: ChatMessage[], message: ChatMessage, firstAfter: number, extra: Partial<Props> = {}): StoryBeatInput<Props>[] {
  const steps = streamSteps(message.content, 1);
  return steps.map((content, index) => {
    const done = index === steps.length - 1;
    const shown: ChatMessage = done ? message : { ...message, content, status: "streaming", parts: undefined };
    return { id: `${id}-${index + 1}`, after: index === 0 ? firstAfter : STREAM_MS, props: { messages: [...before, shown], ...extra } };
  });
}

/**
 * The chat story: the question lands, the agent thinks with two lookups running side by side, the
 * answer streams in, the plan's steps arrive, the plan runs to the send step and the OK docks, then
 * the person approves and the plan finishes. Beats sit 1.2–2.4s apart and text streams a word every
 * 70ms; the docked OK holds 3.5s.
 */
export const AGENT_CHAT_STORY = createStory<Props, AgentChatWorkspacePageState>(
  [
    {
      id: "asked",
      after: 0,
      props: {
        conversations: SAMPLE_CONVERSATIONS,
        messages: [ASK],
        plan: undefined,
        approval: undefined,
        thinking: true,
        thinkingSteps: [
          { label: "Reading Acme's open invoices", status: "active" },
          { label: "Checking payment history and disputes", status: "pending" },
          { label: "Drafting a plan", status: "pending" },
        ],
      },
    },
    {
      id: "parallel-lookups",
      after: 1800,
      props: {
        thinkingSteps: [
          { label: "Reading Acme's open invoices", status: "done", durationMs: 1200 },
          { label: "Checking payment history and disputes", status: "active" },
          { label: "Drafting a plan", status: "active" },
        ],
      },
    },
    ...stream("answer", [ASK], ANSWER, 1600, { thinking: false, thinkingSteps: undefined }),
    ...stream("plan-note", [ASK, ANSWER], PLAN_NOTE, 1400),
    ...SAMPLE_PLAN_STEPS.map((_, index) => ({
      id: `plan-step-${index + 1}`,
      after: index === 0 ? 1200 : 320,
      props: {
        plan: {
          ...SAMPLE_PLAN,
          status: index === SAMPLE_PLAN_STEPS.length - 1 ? ("draft" as const) : ("drafting" as const),
          steps: SAMPLE_PLAN_STEPS.slice(0, index + 1),
        },
      },
    })),
    {
      id: "plan-runs",
      after: 2400,
      props: { messages: SAMPLE_MESSAGES_WAITING.slice(0, 4), plan: { ...RUNNING, currentStepId: "s1" } },
    },
    { id: "drafts-ready", after: 1800, props: { plan: { ...RUNNING, currentStepId: "s2" } } },
    {
      id: "approval-docks",
      after: 1800,
      props: { conversations: SAMPLE_CONVERSATIONS_WAITING, messages: SAMPLE_MESSAGES_WAITING, plan: RUNNING, approval: SAMPLE_APPROVAL },
    },
    {
      id: "approved",
      after: 3500,
      props: { conversations: SAMPLE_CONVERSATIONS, messages: SAMPLE_MESSAGES_APPROVED, plan: { ...RUNNING, currentStepId: "s4" }, approval: APPROVED },
    },
    { id: "call-task", after: 1800, props: { plan: { ...RUNNING, currentStepId: "s5" } } },
    { id: "complete", after: 1800, props: { plan: { ...RUNNING, status: "complete", currentStepId: undefined, footerNote: "5 of 5 · 3m 04s" } } },
  ],
  frame,
);
