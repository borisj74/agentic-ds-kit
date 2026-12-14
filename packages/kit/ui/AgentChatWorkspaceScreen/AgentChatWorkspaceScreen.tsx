"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  Bot,
  FileText,
  LayoutGrid,
  Link as LinkIcon,
  Menu,
  MessagesSquare,
  PanelRight,
  Plus,
  Search,
  Users,
} from "lucide-react";
import type { AgentPlanStatus } from "../AgentPlan/AgentPlan.types";
import { AgentTrail } from "../AgentTrail";
import type { AgentTrailStep } from "../AgentTrail/AgentTrail.types";
import { Alert } from "../Alert";
import { ApprovalCard } from "../ApprovalCard";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import type { ApprovalCardStatus } from "../ApprovalCard/ApprovalCard.types";
import { Button } from "../Button";
import { Card } from "../Card";
import { Chat } from "../Chat";
import type { ChatMessage, ChatPlan } from "../Chat/Chat.types";
import { Drawer } from "../Drawer";
import { DropdownMenu } from "../DropdownMenu";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { Scorecard } from "../Scorecard";
import { SegmentedControl } from "../SegmentedControl";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import { Skeleton } from "../Skeleton";
import { Table } from "../Table";
import { Tabs } from "../Tabs";
import { Toast } from "../Toast";
import {
  SAMPLE_CHAT_USER,
  SAMPLE_CHAT_WORKSPACE,
  SAMPLE_CONTEXT,
  SAMPLE_CONVERSATIONS,
  SAMPLE_MESSAGES,
} from "./agentChatWorkspace.sample";
import type {
  AgentChatWorkspaceContextTab,
  AgentChatWorkspaceConversation,
  AgentChatWorkspaceDestination,
  AgentChatWorkspacePaymentMonth,
  AgentChatWorkspacePlan,
  AgentChatWorkspaceScreenProps,
} from "./AgentChatWorkspaceScreen.types";
import styles from "./AgentChatWorkspaceScreen.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { ShimmerText } from "../ShimmerText";

export type {
  AgentChatWorkspaceApproval,
  AgentChatWorkspaceContext,
  AgentChatWorkspaceContextTab,
  AgentChatWorkspaceConversation,
  AgentChatWorkspaceDestination,
  AgentChatWorkspaceError,
  AgentChatWorkspaceInvoice,
  AgentChatWorkspacePaymentHistory,
  AgentChatWorkspacePaymentMonth,
  AgentChatWorkspacePlan,
  AgentChatWorkspaceScreenProps,
  AgentChatWorkspaceUser,
  AgentChatWorkspaceWorkspace,
} from "./AgentChatWorkspaceScreen.types";

/* Below a --grid-breakpoint-* value, read at runtime so the screen follows the token. */
function belowQuery(token: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return `(width < ${value || fallback})`;
}

function useBelow(token: string, fallback: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(belowQuery(token, fallback));
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(belowQuery(token, fallback)).matches,
    () => false,
  );
}

type ChatFilter = "all" | "unread" | "approval";

const FILTER_LABEL: Record<ChatFilter, string> = {
  all: "All",
  unread: "Unread",
  approval: "Approvals",
};

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Row badge: Approval wins over unread. Words, never colour alone; short so the title keeps the width. */
function rowBadge(chat: AgentChatWorkspaceConversation): Pick<ListViewItem, "badge" | "badgeTone"> {
  if (chat.needsApproval) return { badge: "Approval", badgeTone: "warning" };
  if (chat.unread) return { badge: `${chat.unread} new`, badgeTone: "brand" };
  return {};
}

/** The Run log follows the plan when the app passes no log of its own. */
function trailFromPlan(plan: AgentChatWorkspacePlan, status: AgentPlanStatus, currentStepId: string | undefined, approvalPending: boolean): AgentTrailStep[] {
  const current = plan.steps.findIndex((step) => step.id === currentStepId);
  return plan.steps.map((step, index) => {
    let stepStatus: AgentTrailStep["status"] = "pending";
    if (status === "complete") stepStatus = "done";
    else if ((status === "running" || status === "failed") && current >= 0) {
      if (index < current) stepStatus = "done";
      else if (index === current) {
        if (status === "failed") stepStatus = "failed";
        else stepStatus = step.needsApproval && approvalPending ? "approval" : "running";
      }
    }
    return { id: step.id, label: step.label, status: stepStatus, sublabel: step.tool ? `${step.tool} ${step.target ?? ""}`.trim() : undefined };
  });
}

const STATUS_WORD: Partial<Record<AgentPlanStatus, string>> = {
  draft: "Plan ready for review",
  accepted: "Plan accepted",
  running: "Working",
  complete: "Plan done",
  failed: "A step failed",
};

/**
 * Screen: chat with an agent that plans, acts and asks first. The shared app nav (in a Drawer below
 * --grid-breakpoint-md), a PageHeader with the chat, then three framed panels: the chat list
 * (search, filter, ListView, New chat), the thread (Chat embedded, with the plan as a plan part in
 * the latest answer, under a dock for the waiting OK and a failed step's Alert) and the case file
 * (Case: balance, payment story, oldest invoices, facts; Run log). Below --grid-breakpoint-md the waiting OK opens in a bottom Drawer.
 * Below --grid-breakpoint-lg the chat list opens in a Drawer; below --grid-breakpoint-md the
 * context does too. Renders its own `<main>`; loading and empty are built in.
 */
export function AgentChatWorkspaceScreen({
  conversations = SAMPLE_CONVERSATIONS,
  selectedConversationId,
  onSelectConversation,
  messages = SAMPLE_MESSAGES,
  plan,
  approval,
  context = SAMPLE_CONTEXT,
  contextTab,
  onContextTabChange,
  thinking = false,
  thinkingSteps,
  error,
  onSend,
  onStop,
  onNewChat,
  onAcceptPlan,
  onApprove,
  onDeny,
  onRetryStep,
  onSkipStep,
  onStopPlan,
  onDenyPlan,
  workspace = SAMPLE_CHAT_WORKSPACE,
  user = SAMPLE_CHAT_USER,
  onNavigate,
  loading = false,
  empty = false,
  className,
  ref,
}: AgentChatWorkspaceScreenProps) {
  const uid = useId();
  const labels = useKitLabels();
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const compact = useBelow("--grid-breakpoint-lg", "80rem");
  const [navOpen, setNavOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ChatFilter>("all");
  const [localSelected, setLocalSelected] = useState<string>();
  const [localTab, setLocalTab] = useState<AgentChatWorkspaceContextTab>("customer");
  const [approvalSheetOpen, setApprovalSheetOpen] = useState(false);
  /* The thread's context chip: removed by its X until another chat opens. */
  const [chipRemovedFor, setChipRemovedFor] = useState<string>();
  const [toastKey, setToastKey] = useState(0);
  const [toastOpen, setToastOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const cardHeight = useRef(0);
  const [cardFits, setCardFits] = useState(true);

  /* Local edits (sent messages, Approve plan, Deny, Approve) last until the matching prop changes. */
  const [sent, setSent] = useState<{ from: ChatMessage[]; items: ChatMessage[] }>({ from: messages, items: [] });
  if (sent.from !== messages) setSent({ from: messages, items: [] });
  const [planLocal, setPlanLocal] = useState<{ from?: AgentChatWorkspacePlan; status?: AgentPlanStatus; current?: string; denied?: boolean }>({ from: plan });
  if (planLocal.from !== plan) setPlanLocal({ from: plan });
  const [approvalLocal, setApprovalLocal] = useState<{ from?: ApprovalCardStatus; status?: ApprovalCardStatus }>({ from: approval?.status });
  if (approvalLocal.from !== approval?.status) setApprovalLocal({ from: approval?.status });

  const noChats = empty || conversations.length === 0;
  const selectedId = selectedConversationId ?? localSelected ?? conversations[0]?.id;
  const selected = noChats || loading ? undefined : conversations.find((chat) => chat.id === selectedId);
  const tab = contextTab ?? localTab;

  const planStatus = planLocal.status ?? plan?.status;
  const currentStepId = planLocal.current ?? plan?.currentStepId;
  const approvalStatus: ApprovalCardStatus = approvalLocal.status ?? approval?.status ?? "pending";
  const approvalPending = Boolean(approval) && approvalStatus === "pending";
  const planDenied = Boolean(planLocal.denied) && planStatus === "draft";
  const planDraft = Boolean(plan) && planStatus === "draft" && !planDenied;
  /* The waiting card opens in a bottom Drawer, with a short Alert in the dock, below
     --grid-breakpoint-md or when the whole card would not fit over the thread's minimum. */
  const approvalInSheet = Boolean(approval) && (narrow || (approvalPending && !cardFits));
  const approvalInDock = Boolean(approval) && (!approvalInSheet || approvalPending);
  const showDock = !loading && !noChats && Boolean(error || approvalInDock);
  /* The plan's Approve plan or the card's Approve is the view's one solid primary while it waits;
     with the card in a Drawer, Send stays solid and the Drawer's Approve is the primary there. */
  const dockWaits = !loading && !noChats && ((approvalPending && !approvalInSheet) || planDraft);

  /* The plan is a plan part in the latest answer, unless the app already put one in the thread. */
  const planPart: ChatPlan | undefined = plan
    ? {
        title: plan.title,
        steps: plan.steps,
        status: planStatus,
        currentStepId,
        footerNote: planDenied ? "Denied by you · just now" : plan.footerNote,
        editable: false,
        acceptLabel: "Approve plan",
        /* Denied stays a draft with no actions until the app changes the plan prop. */
        onAccept: planDenied
          ? undefined
          : () => {
              setPlanLocal((current) => ({ ...current, status: "running", current: plan.steps[0]?.id }));
              onAcceptPlan?.();
            },
        onDeny:
          onDenyPlan && !planDenied
            ? () => {
                setPlanLocal((current) => ({ ...current, denied: true }));
                onDenyPlan();
              }
            : undefined,
        onStop: onStopPlan,
        onSkipStep,
        onRetryStep,
      }
    : undefined;
  const hasOwnPlan = messages.some((message) => message.parts?.some((part) => part.type === "plan"));
  let planAt = -1;
  if (planPart && !hasOwnPlan) {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index].role === "assistant") {
        planAt = index;
        break;
      }
    }
  }
  const thread: ChatMessage[] = [
    ...messages.map((message, index) =>
      index === planAt && planPart ? { ...message, parts: [...(message.parts ?? []), { type: "plan" as const, plan: planPart }] } : message,
    ),
    ...sent.items,
  ];

  /* Does the waiting card fit in the dock with the thread at its minimum? Measured on resize; the
     card's height is kept from when it was last in the dock. */
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || narrow || loading || noChats || !approvalPending) return;
    function measure() {
      if (!frame) return;
      if (cardRef.current) cardHeight.current = cardRef.current.offsetHeight;
      const style = getComputedStyle(frame);
      const inner = frame.clientHeight - parseFloat(style.paddingBlockStart) - parseFloat(style.paddingBlockEnd);
      const gap = parseFloat(style.rowGap) || 0;
      const chatMin = chatRef.current ? parseFloat(getComputedStyle(chatRef.current).minBlockSize) || 0 : 0;
      const errorHeight = errorRef.current ? errorRef.current.offsetHeight + gap : 0;
      setCardFits(cardHeight.current + errorHeight <= inner - gap - chatMin);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    if (cardRef.current) observer.observe(cardRef.current);
    measure();
    return () => observer.disconnect();
  }, [narrow, loading, noChats, approvalPending, approvalInSheet, error]);

  /* Approve, from the card or the app, says so in a Toast. */
  const lastApproval = useRef(approvalStatus);
  useEffect(() => {
    if (lastApproval.current === "pending" && approvalStatus === "approved") {
      setToastKey((key) => key + 1);
      setToastOpen(true);
    }
    lastApproval.current = approvalStatus;
  }, [approvalStatus]);

  /* "/" puts focus in search, unless focus is already in a text field. */
  useEffect(() => {
    if (loading || noChats || compact) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [loading, noChats, compact]);

  function go(destination: AgentChatWorkspaceDestination) {
    setNavOpen(false);
    onNavigate?.(destination);
  }

  function selectChat(id: string) {
    setLocalSelected(id);
    setListOpen(false);
    onSelectConversation?.(id);
  }

  function changeTab(next: AgentChatWorkspaceContextTab) {
    setLocalTab(next);
    onContextTabChange?.(next);
  }

  function send(text: string) {
    setSent((current) => ({
      ...current,
      items: [...current.items, { id: `${uid}-sent-${current.items.length}`, role: "user", content: text }],
    }));
    onSend?.(text);
  }

  const unreadTotal = noChats ? 0 : conversations.filter((chat) => chat.unread || chat.needsApproval).length;
  const nav = (inDrawer = false) => (
    <AppNav
      label="App"
      workspace={workspace}
      groups={withBadge(NAV, "chats", unreadTotal ? String(unreadTotal) : undefined)}
      active="chats"
      onNavigate={(id) => go(id as AgentChatWorkspaceDestination)}
      user={user}
      inDrawer={inDrawer}
    />
  );

  const needle = query.trim().toLowerCase();
  const shown = conversations.filter((chat) => {
    if (filter === "unread" && !chat.unread) return false;
    if (filter === "approval" && !chat.needsApproval) return false;
    if (!needle) return true;
    return [chat.title, chat.preview, chat.agent.name].some((text) => text?.toLowerCase().includes(needle));
  });

  const newChat = (
    <Button size="sm" appearance="outline" mode="neutral" iconStart={Plus} onClick={onNewChat} disabled={loading}>
      New chat
    </Button>
  );

  const chatList = (
    <div className={styles.listBody}>
      <div role="search" aria-label="Filter chats" className={styles.listTools}>
        <Input
          ref={searchRef}
          id={`${uid}-search`}
          type="search"
          size="sm"
          iconStart={Search}
          ariaLabel="Search chats"
          placeholder="Search chats"
          aria-keyshortcuts={compact ? undefined : "/"}
          value={query}
          onChange={setQuery}
          disabled={loading || noChats}
        />
        <SegmentedControl
          size="sm"
          fullWidth
          ariaLabel="Show"
          value={filter}
          onChange={(value) => setFilter(value as ChatFilter)}
          disabled={loading || noChats}
          items={(Object.keys(FILTER_LABEL) as ChatFilter[]).map((value) => ({
            value,
            label: FILTER_LABEL[value],
          }))}
        />
      </div>
      {loading ? (
        <Skeleton layout="list" lines={5} label="Loading chats" />
      ) : (
        <div className={styles.listScroll}>
        <ListView
          label="Chats"
          size="sm"
          flush
          truncate="both"
          selection="single"
          selected={selected ? [selected.id] : []}
          onSelectedChange={(ids) => {
            if (ids[0]) selectChat(ids[0]);
          }}
          items={(noChats ? [] : shown).map((chat) => ({
            id: chat.id,
            primary: chat.title,
            value: chat.lastActivity,
            secondary: chat.preview ?? chat.agent.name,
            name: chat.agent.name,
            initials: chat.agent.initials,
            src: chat.agent.src,
            avatarTone: "neutral",
            ...rowBadge(chat),
          }))}
          empty={
            noChats
              ? { title: "No chats yet", description: "Start one with New chat. Chats with agents show here." }
              : { title: "No chat matches", description: "Try another word, or show all chats." }
          }
        />
        </div>
      )}
    </div>
  );

  const runLog = context.runLog ?? (plan ? trailFromPlan(plan, planStatus ?? plan.status, currentStepId, approvalPending) : []);

  /* The case file: the overdue invoices oldest first, the three oldest by number and the rest in one row. */
  const overdue = context.invoices
    .filter((invoice) => invoice.status === "overdue")
    .sort((a, b) => (b.daysOverdue ?? 0) - (a.daysOverdue ?? 0));
  const oldest = overdue.slice(0, 3);
  const rest = overdue.slice(3);
  const restDays = rest.flatMap((invoice) => (invoice.daysOverdue === undefined ? [] : [invoice.daysOverdue]));
  const oldestDays = overdue[0]?.daysOverdue;
  const restLabel =
    rest.length && restDays.length
      ? `${rest.length} more, ${Math.min(...restDays)}–${plural(Math.max(...restDays), "day")} late`
      : `${rest.length} more`;
  const caseFile = (
    <div className={styles.caseFile}>
      {context.balance ? (
        <Scorecard
          size="md"
          appearance="plain"
          label="Balance overdue"
          value={context.balance}
          hint={
            overdue.length
              ? [plural(overdue.length, "invoice"), oldestDays !== undefined ? `oldest ${plural(oldestDays, "day")}` : undefined]
                  .filter(Boolean)
                  .join(" · ")
              : undefined
          }
        />
      ) : null}
      {context.paymentHistory ? (
        <Card size="sm" headingLevel={3} title={context.paymentHistory.summary} source={context.paymentHistory.note}>
          <PaymentStrip months={context.paymentHistory.months} />
        </Card>
      ) : null}
      {overdue.length ? (
        <section className={styles.caseSection} aria-labelledby={`${uid}-overdue`}>
          <div className={styles.caseHead}>
            <h3 id={`${uid}-overdue`} className={styles.caseTitle}>
              Overdue invoices
            </h3>
            <Button size="sm" appearance="ghost" mode="primary" aria-label={`All ${overdue.length} overdue invoices`} onClick={() => go("invoices")}>
              {`All ${overdue.length}`}
            </Button>
          </div>
          <Table
            size="sm"
            columns={[
              { key: "number", header: "Invoice", compact: true },
              { key: "late", header: "Late", compact: true },
              { key: "amount", header: "Amount", numeric: true },
            ]}
            rows={oldest.map((invoice) => ({
              number: invoice.number,
              late:
                invoice.daysOverdue !== undefined ? (
                  <Badge tone="warning" size="sm">
                    {plural(invoice.daysOverdue, "day")}
                  </Badge>
                ) : (
                  `Due ${invoice.due}`
                ),
              amount: invoice.amount,
            }))}
            footer={rest.length ? { label: restLabel, value: context.restAmount ?? "" } : undefined}
          />
        </section>
      ) : null}
      {context.customer.length ? (
        <ListView
          label={`${context.name} details`}
          size="xs"
          flush
          truncate="both"
          items={context.customer.map((row, index) => ({ id: `c${index}`, primary: row.label, value: row.value }))}
        />
      ) : null}
    </div>
  );

  const contextBody = loading ? (
    <Skeleton layout="list" lines={6} label="Loading context" />
  ) : noChats ? (
    <Empty size="sm" kind="no-data" icon={PanelRight} title="Open a chat to see its case file and run." />
  ) : (
    <Tabs
      size="sm"
      ariaLabel="Case file"
      value={tab}
      onChange={(id) => changeTab(id as AgentChatWorkspaceContextTab)}
      items={[
        {
          id: "customer",
          label: "Case",
          content: caseFile,
        },
        {
          id: "run-log",
          label: "Run log",
          content: runLog.length ? (
            <AgentTrail title={plan?.title ?? "Run"} icon={Bot} variant="list" steps={runLog} />
          ) : (
            <Empty size="sm" kind="no-data" title="Nothing has run in this chat yet." />
          ),
        },
      ]}
    />
  );

  const approvalCard = approval ? (
    <ApprovalCard
      ref={approvalInSheet ? undefined : cardRef}
      key={approval.title}
      title={approval.title}
      description={approval.description}
      risk={approval.risk}
      action={approval.action}
      facts={approval.facts}
      status={approvalStatus}
      resolvedBy={approval.resolvedBy ?? (approvalLocal.status ? "you" : undefined)}
      resolvedAt={approval.resolvedAt ?? (approvalLocal.status ? "just now" : undefined)}
      onApprove={() => {
        setApprovalLocal((current) => ({ ...current, status: "approved" }));
        setApprovalSheetOpen(false);
        onApprove?.();
      }}
      onDeny={() => {
        setApprovalLocal((current) => ({ ...current, status: "denied" }));
        setApprovalSheetOpen(false);
        onDeny?.();
      }}
    />
  ) : null;

  const dock = showDock ? (
    <section className={styles.dock} aria-label="Approvals">
      {error ? (
        <Alert ref={errorRef} variant="danger" placement="inline" title={error.title}>
          {error.description}
        </Alert>
      ) : null}
      {approval && approvalInSheet ? (
        approvalPending ? (
          <Alert
            variant="warning"
            placement="inline"
            title={approval.title}
            action={{ label: "Review", onClick: () => setApprovalSheetOpen(true) }}
          >
            {`${selected?.agent.name ?? "The agent"} waits for your OK.`}
          </Alert>
        ) : null
      ) : (
        approvalCard
      )}
    </section>
  ) : null;

  const agentName = selected?.agent.name ?? "the agent";
  const overdueCount = context.invoices.filter((invoice) => invoice.status === "overdue").length;
  const chatContext =
    selected && chipRemovedFor !== selected.id
      ? {
          label: overdueCount ? `${context.name} · ${plural(overdueCount, "overdue invoice")}` : context.name,
          onRemove: () => setChipRemovedFor(selected.id),
        }
      : undefined;
  /* A draft plan with a step that needs your OK says so; a draft without one is ready for review. */
  const planWaits = planDraft && Boolean(plan?.steps.some((step) => step.needsApproval));
  const title = loading ? "Chats" : selected?.title ?? (noChats ? "Chats" : "New chat");
  const state = thinking
    ? "Thinking"
    : approvalPending
      ? "Needs your OK"
      : error
        ? "A step failed"
        : planWaits
          ? "Plan waiting for your OK"
          : planStatus
            ? STATUS_WORD[planStatus]
            : undefined;
  // The plan's running word shimmers (kit ShimmerText) and crossfades to plain text when the state moves on.
  const stateRunning = state !== undefined && !thinking && !approvalPending && !error && planStatus === "running";
  const subtitle = loading ? undefined : noChats ? (
    "No chats yet"
  ) : (
    <>
      {agentName}
      {state ? (
        <>
          {" · "}
          <BlurCrossfade contentKey={`${stateRunning ? "running" : "rest"}|${state}`}>
            {stateRunning ? <ShimmerText size="sm">{state}</ShimmerText> : state}
          </BlurCrossfade>
        </>
      ) : null}
    </>
  );

  const centre = (
    <section ref={frameRef} className={cx(styles.frame, styles.threadFrame, showDock && styles.withDock)} aria-label={`Chat: ${title}`}>
      {dock}
      <div ref={chatRef} className={styles.threadBody}>
      <Chat
        embedded
        context={chatContext}
        title={title}
        messages={loading || noChats ? [] : thread}
        loading={loading}
        isThinking={thinking}
        thinkingSteps={thinkingSteps}
        onStop={thinking ? onStop : undefined}
        onSend={send}
        sendAppearance={dockWaits ? "soft" : "solid"}
        placeholder={loading ? undefined : `Message ${agentName}`}
        greeting={noChats ? "What should an agent look into?" : undefined}
        intro={
          noChats
            ? "Ask about an account, an invoice or a run. Agents plan first and ask before they email, charge or change anything."
            : undefined
        }
        suggestions={
          noChats
            ? [
                { label: "Which customers are more than 30 days overdue?", hint: "Collections agent", icon: "Clock" },
                { label: "Draft a payment plan for Brightline Foods", hint: "Collections agent", icon: "CalendarClock" },
                { label: "Why did Vela Retail's card fail?", hint: "Payments agent", icon: "CreditCard" },
              ]
            : undefined
        }
      />
      </div>
    </section>
  );

  /* Copy chat link stays a visible Button; All agents folds into one ⋯ menu beside it. Below
     --grid-breakpoint-md the copy link joins it, after Chats, Case file and Menu. */
  const moreMenu = selected ? (
    <DropdownMenu
      iconStart="Ellipsis"
      ariaLabel={labels.moreActions}
      appearance="outline"
      mode="neutral"
      align="end"
      onSelect={(id) => {
        if (id === "copy") void navigator.clipboard?.writeText(window.location.href);
        if (id === "agents") go("agents");
      }}
      groups={[
        {
          items: [
            ...(narrow ? [{ id: "copy", label: "Copy chat link", icon: LinkIcon }] : []),
            { id: "agents", label: "All agents", icon: Bot },
          ],
        },
      ]}
    />
  ) : null;
  const headerActions = (
    <>
      {compact && !narrow ? (
        <Button appearance="outline" mode="neutral" iconStart={MessagesSquare} aria-expanded={listOpen} onClick={() => setListOpen(true)}>
          Chats
        </Button>
      ) : null}
      {narrow ? (
        <>
          <IconButton
            icon={MessagesSquare}
            ariaLabel="Chats"
            appearance="outline"
            mode="neutral"
            aria-expanded={listOpen}
            onClick={() => setListOpen(true)}
          />
          <Button appearance="outline" mode="neutral" iconStart={PanelRight} aria-expanded={contextOpen} onClick={() => setContextOpen(true)}>
            Case file
          </Button>
          <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
        </>
      ) : selected ? (
        <Button
          appearance="outline"
          mode="neutral"
          iconStart={LinkIcon}
          onClick={() => void navigator.clipboard?.writeText(window.location.href)}
        >
          Copy chat link
        </Button>
      ) : null}
      {moreMenu}
    </>
  );

  const workspaceClass = cx(
    "layout-workspace",
    !compact && !narrow && "layout-workspace--start-rail",
    narrow && "layout-workspace--flush",
    styles.workspace,
  );

  return (
    <div ref={ref} {...nisthaAttr("agent-chat-workspace")} className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}>
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav()}
        <main className={cx("layout-canvas", styles.page)} aria-label={`Chats: ${title}`} aria-busy={loading || undefined}>
          <div className="layout-header">
            <PageHeader
              title={title}
              subtitle={subtitle}
              breadcrumbs={selected ? [{ label: "Chats", onClick: () => go("chats") }, { label: selected.title }] : undefined}
              actions={headerActions}
            />
          </div>
          <div className={workspaceClass}>
            {!compact && !narrow ? (
              <aside className={styles.frame} aria-labelledby={`${uid}-chats`}>
                <div className={styles.frameBar}>
                  <span className={styles.frameTitle}>
                    <h2 id={`${uid}-chats`} className={styles.frameName}>
                      Chats
                    </h2>
                  </span>
                  {newChat}
                </div>
                {chatList}
              </aside>
            ) : null}
            {centre}
            {narrow ? null : (
              <aside className={styles.frame} aria-labelledby={`${uid}-context`}>
                <div className={styles.frameBar}>
                  <span className={styles.frameTitle}>
                    {noChats || loading ? null : <Avatar name={context.name} size="sm" shape="square" />}
                    <h2 id={`${uid}-context`} className={styles.frameName}>
                      {noChats || loading ? "Case file" : context.name}
                    </h2>
                  </span>
                </div>
                <div className={styles.panelBody}>{contextBody}</div>
              </aside>
            )}
          </div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav(true)}
        </Drawer>
      ) : null}
      {compact || narrow ? (
        <Drawer
          open={listOpen}
          onClose={() => setListOpen(false)}
          side="left"
          size="sm"
          fullScreenBelow="sm"
          title="Chats"
          description={loading ? undefined : noChats ? "No chats yet" : plural(conversations.length, "chat")}
          footer={newChat}
        >
          {chatList}
        </Drawer>
      ) : null}
      {narrow ? (
        <Drawer
          open={contextOpen}
          onClose={() => setContextOpen(false)}
          side="right"
          size="md"
          fullScreenBelow="sm"
          eyebrow="Case file"
          title={noChats || loading ? "Case file" : context.name}
        >
          {contextBody}
        </Drawer>
      ) : null}
      {approvalInSheet ? (
        <Drawer
          open={approvalSheetOpen && approvalPending}
          onClose={() => setApprovalSheetOpen(false)}
          side="bottom"
          size="md"
          eyebrow="Needs your OK"
          title={approval?.title ?? "Approval"}
        >
          {approvalCard}
        </Drawer>
      ) : null}
      <Toast
        key={toastKey}
        open={toastOpen}
        onClose={() => setToastOpen(false)}
        status="success"
        size="md"
        title="Approved"
        description={`${agentName} carries on with the plan.`}
      />
    </div>
  );
}

const NAV: AppNavGroup[] = [
  {
    rows: [
      { id: "overview", label: "Overview", icon: LayoutGrid },
      { id: "chats", label: "Chats", icon: MessagesSquare },
      {
        id: "agents-menu",
        label: "Agents",
        icon: Bot,
        items: [
          { id: "agents", label: "All agents" },
          { id: "runs", label: "Runs" },
          { id: "workflows", label: "Workflows" },
        ],
      },
    ],
  },
  {
    label: "Billing",
    rows: [
      { id: "customers", label: "Customers", icon: Users },
      { id: "invoices", label: "Invoices", icon: FileText },
    ],
  },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The year of payments: 12 cells, January first, each named by its month and status for screen readers. */
function PaymentStrip({ months }: { months: AgentChatWorkspacePaymentMonth[] }) {
  return (
    <div className={styles.strip}>
      <ol className={styles.stripCells} aria-label="Payments, Jan to Dec">
        {MONTHS.map((month, index) => {
          const status = months[index];
          return (
            <li key={month} className={cx(styles.stripCell, status && styles[status])}>
              <span className={styles.srOnly}>{`${month}, ${status ?? "no data"}`}</span>
            </li>
          );
        })}
      </ol>
      <div className={styles.stripEnds} aria-hidden="true">
        <span>{MONTHS[0]}</span>
        <span>{MONTHS[11]}</span>
      </div>
    </div>
  );
}
