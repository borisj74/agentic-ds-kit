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
import { AgentPlan } from "../AgentPlan";
import type { AgentPlanStatus } from "../AgentPlan/AgentPlan.types";
import { AgentTrail } from "../AgentTrail";
import type { AgentTrailStep } from "../AgentTrail/AgentTrail.types";
import { Alert } from "../Alert";
import { ApprovalCard } from "../ApprovalCard";
import type { ApprovalCardStatus } from "../ApprovalCard/ApprovalCard.types";
import { Button } from "../Button";
import { Chat } from "../Chat";
import type { ChatMessage } from "../Chat/Chat.types";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { SegmentedControl } from "../SegmentedControl";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { Skeleton } from "../Skeleton";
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
  AgentChatWorkspacePlan,
  AgentChatWorkspaceScreenProps,
} from "./AgentChatWorkspaceScreen.types";
import styles from "./AgentChatWorkspaceScreen.module.css";

export type {
  AgentChatWorkspaceApproval,
  AgentChatWorkspaceContext,
  AgentChatWorkspaceContextTab,
  AgentChatWorkspaceConversation,
  AgentChatWorkspaceDestination,
  AgentChatWorkspaceError,
  AgentChatWorkspaceInvoice,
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
 * (search, filter, ListView, New chat), the thread (a decision dock with the plan, the waiting OK
 * and a failed step's Alert, over Chat embedded) and the context (Customer, Invoices, Run log).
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
  workspace = SAMPLE_CHAT_WORKSPACE,
  user = SAMPLE_CHAT_USER,
  onNavigate,
  loading = false,
  empty = false,
  className,
  ref,
}: AgentChatWorkspaceScreenProps) {
  const uid = useId();
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const compact = useBelow("--grid-breakpoint-lg", "80rem");
  const [navOpen, setNavOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ChatFilter>("all");
  const [localSelected, setLocalSelected] = useState<string>();
  const [localTab, setLocalTab] = useState<AgentChatWorkspaceContextTab>("customer");
  const [planOpen, setPlanOpen] = useState(false);
  const [toastKey, setToastKey] = useState(0);
  const [toastOpen, setToastOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  /* Local edits (sent messages, Accept plan, Approve / Deny) last until the matching prop changes. */
  const [sent, setSent] = useState<{ from: ChatMessage[]; items: ChatMessage[] }>({ from: messages, items: [] });
  if (sent.from !== messages) setSent({ from: messages, items: [] });
  const [planLocal, setPlanLocal] = useState<{ from?: AgentChatWorkspacePlan; status?: AgentPlanStatus; current?: string }>({ from: plan });
  if (planLocal.from !== plan) setPlanLocal({ from: plan });
  const [approvalLocal, setApprovalLocal] = useState<{ from?: ApprovalCardStatus; status?: ApprovalCardStatus }>({ from: approval?.status });
  if (approvalLocal.from !== approval?.status) setApprovalLocal({ from: approval?.status });

  const noChats = empty || conversations.length === 0;
  const selectedId = selectedConversationId ?? localSelected ?? conversations[0]?.id;
  const selected = noChats || loading ? undefined : conversations.find((chat) => chat.id === selectedId);
  const tab = contextTab ?? localTab;
  const thread = [...messages, ...sent.items];

  const planStatus = planLocal.status ?? plan?.status;
  const currentStepId = planLocal.current ?? plan?.currentStepId;
  const approvalStatus: ApprovalCardStatus = approvalLocal.status ?? approval?.status ?? "pending";
  const approvalPending = Boolean(approval) && approvalStatus === "pending";
  const planDraft = Boolean(plan) && planStatus === "draft";
  /* The dock's Accept plan or Approve is the view's one solid primary while it waits. */
  const dockWaits = !loading && !noChats && (approvalPending || planDraft);
  const showDock = !loading && !noChats && Boolean(plan || approval || error);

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
        <ListView
          className={styles.list}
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
            secondary: [chat.lastActivity, chat.preview ? `${chat.agent.name}: ${chat.preview}` : chat.agent.name].join(" · "),
            name: chat.agent.name,
            initials: chat.agent.initials,
            src: chat.agent.src,
            ...rowBadge(chat),
          }))}
          empty={
            noChats
              ? { title: "No chats yet", description: "Start one with New chat. Chats with agents show here." }
              : { title: "No chat matches", description: "Try another word, or show all chats." }
          }
        />
      )}
    </div>
  );

  const runLog = context.runLog ?? (plan ? trailFromPlan(plan, planStatus ?? plan.status, currentStepId, approvalPending) : []);

  const contextBody = loading ? (
    <Skeleton layout="list" lines={6} label="Loading context" />
  ) : noChats ? (
    <Empty size="sm" kind="no-data" icon={PanelRight} title="Open a chat to see its customer, invoices and run." />
  ) : (
    <Tabs
      size="sm"
      ariaLabel="Context"
      value={tab}
      onChange={(id) => changeTab(id as AgentChatWorkspaceContextTab)}
      items={[
        {
          id: "customer",
          label: "Customer",
          content: (
            <ListView
              label={`${context.name} details`}
              size="sm"
              flush
              truncate="secondary"
              items={context.customer.map((row, index) => ({ id: `c${index}`, primary: row.label, secondary: row.value }))}
            />
          ),
        },
        {
          id: "invoices",
          label: "Invoices",
          count: context.invoices.length,
          content: (
            <ListView
              label={`${context.name} invoices`}
              size="sm"
              flush
              items={context.invoices.map((invoice) => ({
                id: invoice.id,
                primary: invoice.number,
                secondary:
                  invoice.status === "overdue" && invoice.daysOverdue !== undefined
                    ? `Due ${invoice.due} · ${plural(invoice.daysOverdue, "day")} late`
                    : `Due ${invoice.due}`,
                value: invoice.amount,
                badge: INVOICE_BADGE[invoice.status].label,
                badgeTone: INVOICE_BADGE[invoice.status].tone,
              }))}
              empty={{ title: "No open invoices" }}
            />
          ),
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

  const dock = showDock ? (
    <section className={styles.dock} aria-label="Plan and approvals">
      {error ? (
        <Alert variant="danger" placement="inline" title={error.title}>
          {error.description}
        </Alert>
      ) : null}
      {approval ? (
        <ApprovalCard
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
            onApprove?.();
          }}
          onDeny={() => {
            setApprovalLocal((current) => ({ ...current, status: "denied" }));
            onDeny?.();
          }}
        />
      ) : null}
      {plan ? (
        <AgentPlan
          title={plan.title}
          steps={plan.steps}
          status={planStatus}
          currentStepId={currentStepId}
          footerNote={plan.footerNote}
          editable={false}
          collapsed={approvalPending && !planOpen}
          onCollapsedChange={approvalPending ? (collapsed) => setPlanOpen(!collapsed) : undefined}
          onAccept={() => {
            setPlanLocal((current) => ({ ...current, status: "running", current: plan.steps[0]?.id }));
            onAcceptPlan?.();
          }}
          onStop={onStopPlan}
          onSkipStep={onSkipStep}
          onRetryStep={onRetryStep}
        />
      ) : null}
    </section>
  ) : null;

  const agentName = selected?.agent.name ?? "the agent";
  const title = loading ? "Chats" : selected?.title ?? (noChats ? "Chats" : "New chat");
  const state = thinking
    ? "Thinking"
    : approvalPending
      ? "Needs your OK"
      : error
        ? "A step failed"
        : planStatus
          ? STATUS_WORD[planStatus]
          : undefined;
  const subtitle = loading
    ? undefined
    : noChats
      ? "No chats yet"
      : [agentName, context.name, state].filter(Boolean).join(" · ");

  const centre = (
    <section className={cx(styles.frame, styles.threadFrame, showDock && styles.withDock)} aria-label={`Chat: ${title}`}>
      {dock}
      <Chat
        className={styles.chat}
        embedded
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
    </section>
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
              actions={
                compact || narrow ? (
                  <span className={styles.headerActions}>
                    <Button
                      size="sm"
                      appearance="outline"
                      mode="neutral"
                      iconStart={MessagesSquare}
                      aria-expanded={listOpen}
                      onClick={() => setListOpen(true)}
                    >
                      Chats
                    </Button>
                    {narrow ? (
                      <Button
                        size="sm"
                        appearance="outline"
                        mode="neutral"
                        iconStart={PanelRight}
                        aria-expanded={contextOpen}
                        onClick={() => setContextOpen(true)}
                      >
                        Context
                      </Button>
                    ) : null}
                    {narrow ? (
                      <IconButton
                        icon={Menu}
                        ariaLabel="Menu"
                        appearance="ghost"
                        mode="neutral"
                        size="sm"
                        aria-expanded={navOpen}
                        onClick={() => setNavOpen(true)}
                      />
                    ) : null}
                  </span>
                ) : undefined
              }
              overflowActions={
                selected
                  ? [
                      {
                        id: "copy",
                        label: "Copy chat link",
                        icon: LinkIcon,
                        onSelect: () => void navigator.clipboard?.writeText(window.location.href),
                      },
                      { id: "agents", label: "All agents", icon: Bot, onSelect: () => go("agents") },
                    ]
                  : undefined
              }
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
                    <h2 id={`${uid}-context`} className={styles.frameName}>
                      {noChats || loading ? "Context" : context.name}
                    </h2>
                    {noChats || loading ? null : <span className={styles.frameMeta}>Context</span>}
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
          eyebrow="Context"
          title={noChats || loading ? "Context" : context.name}
        >
          {contextBody}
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

const INVOICE_BADGE = {
  overdue: { label: "Overdue", tone: "danger" },
  due: { label: "Due", tone: "neutral" },
  paid: { label: "Paid", tone: "success" },
} as const;
