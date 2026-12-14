"use client";

import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Archive,
  AtSign,
  BellOff,
  Bot,
  CircleX,
  Clock,
  CreditCard,
  ExternalLink,
  Hand,
  Info,
  Inbox,
  LayoutGrid,
  ListChecks,
  Mail,
  MailOpen,
  Menu,
  Search,
  Settings,
  ShieldQuestion,
  Users,
} from "lucide-react";
import { Alert } from "../Alert";
import { ApprovalCard } from "../ApprovalCard";
import { Button } from "../Button";
import type { KitIcon } from "../Button/lucideName";
import { Card } from "../Card";
import { CommentThread } from "../CommentThread";
import type { ThreadComment } from "../CommentThread/CommentThread.types";
import { Drawer } from "../Drawer";
import { DropdownMenu } from "../DropdownMenu";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import type { ListViewAction, ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { SegmentedControl } from "../SegmentedControl";
import { Select } from "../Select";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { Skeleton } from "../Skeleton";
import { Switch } from "../Switch";
import { Toast } from "../Toast";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { SAMPLE_INBOX_ME, SAMPLE_INBOX_USER, SAMPLE_INBOX_WORKSPACE, SAMPLE_NOTIFICATIONS } from "./notificationsInbox.sample";
import type {
  NotificationsInboxAction,
  NotificationsInboxComment,
  NotificationsInboxDay,
  NotificationsInboxDestination,
  NotificationsInboxFilter,
  NotificationsInboxKind,
  NotificationsInboxNavigateDetail,
  NotificationsInboxNotification,
  NotificationsInboxScreenProps,
} from "./NotificationsInboxScreen.types";
import styles from "./NotificationsInboxScreen.module.css";

export type {
  NotificationsInboxAction,
  NotificationsInboxAgent,
  NotificationsInboxApproval,
  NotificationsInboxComment,
  NotificationsInboxDay,
  NotificationsInboxDestination,
  NotificationsInboxFilter,
  NotificationsInboxKind,
  NotificationsInboxNavigateDetail,
  NotificationsInboxNotification,
  NotificationsInboxPayment,
  NotificationsInboxPerson,
  NotificationsInboxPlan,
  NotificationsInboxRelated,
  NotificationsInboxRelatedItem,
  NotificationsInboxRun,
  NotificationsInboxScreenProps,
  NotificationsInboxUser,
  NotificationsInboxWorkspace,
} from "./NotificationsInboxScreen.types";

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

const NAV: AppNavGroup[] = [
  { rows: [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "inbox", label: "Inbox", icon: Inbox },
    { id: "customers", label: "Customers", icon: Users },
    { id: "agents-menu", label: "Agents", icon: Bot, items: [
      { id: "agents", label: "All agents" },
      { id: "runs", label: "Runs" },
    ] },
    { id: "settings", label: "Settings", icon: Settings },
  ] },
];

/** Kind in words and an icon: a neutral Badge on the row, never colour alone. danger tints the icon only. */
const KIND: Record<NotificationsInboxKind, { label: string; icon: KitIcon; danger?: boolean }> = {
  approval: { label: "Approval", icon: ShieldQuestion },
  "failed-run": { label: "Failed run", icon: CircleX, danger: true },
  plan: { label: "Plan", icon: ListChecks },
  mention: { label: "Mention", icon: AtSign },
  payment: { label: "Payment failed", icon: CreditCard, danger: true },
  system: { label: "System", icon: Info },
};

const FILTER_LABEL: Record<NotificationsInboxFilter, string> = {
  all: "All",
  "needs-you": "Needs you",
  mentions: "Mentions",
  agents: "Agents",
  billing: "Billing",
};

const DAYS: { id: NotificationsInboxDay; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "earlier", label: "Earlier" },
];

const RISK_WORD = { low: "Low", medium: "Medium", high: "High" } as const;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** An approval needs you until you decide; the rest (a failed run, a plan, a failed payment) while needsYou is set. */
function needsYou(item: NotificationsInboxNotification): boolean {
  if (!item.needsYou) return false;
  return !item.approval || (item.approval.status ?? "pending") === "pending";
}

function matchesFilter(item: NotificationsInboxNotification, filter: NotificationsInboxFilter): boolean {
  if (filter === "needs-you") return needsYou(item);
  if (filter === "mentions") return item.kind === "mention";
  if (filter === "agents") return Boolean(item.agent);
  if (filter === "billing") return Boolean(item.billing);
  return true;
}

function dayLabel(day: NotificationsInboxDay): string {
  return DAYS.find((entry) => entry.id === day)?.label ?? day;
}

/** "Today, 09:42"; an Earlier time is already a date, shown as given. */
function when(item: NotificationsInboxNotification): string {
  return item.day === "earlier" ? item.time : `${dayLabel(item.day)}, ${item.time}`;
}

function toThread(comments: NotificationsInboxComment[]): ThreadComment[] {
  return comments.map((comment) => ({
    id: comment.id,
    author: { id: comment.author.id, name: comment.author.name, avatarSrc: comment.author.src },
    createdAt: comment.when,
    body: comment.body,
    parentId: comment.parentId,
  }));
}

/** The live note: a kit Toast (role=status). key makes the same words announce again. */
interface Note {
  key: number;
  title: string;
}

/**
 * Screen: the notifications inbox on one page. An app SideNav (Inbox active with the unread count; in a
 * Drawer below --grid-breakpoint-md), a PageHeader with the unread and needs-you counts, Mark all read
 * and a settings IconButton, the filter (All, Needs you, Mentions, Agents, Billing, with counts), search
 * and an Unread only Switch (a Select in place of the filter on phones), then a ListView grouped Needs you
 * first, then by day (Today, Yesterday, Earlier), beside the open notification. The first Needs you row
 * opens on arrival. The detail acts by kind: an ApprovalCard, a failed run with Open run, a plan with
 * Review plan, a failed payment with the customer, a mention's CommentThread with a reply box, then the
 * notifications related to it. Below --grid-breakpoint-md the open row expands in place. Renders its own
 * `<main>`; loading, all caught up and filtered empty are built in.
 */
export function NotificationsInboxScreen({
  notifications: notificationsProp = SAMPLE_NOTIFICATIONS,
  selectedId: selectedProp,
  onSelect,
  filter: filterProp,
  onFilterChange,
  onAction,
  onNavigate,
  workspace = SAMPLE_INBOX_WORKSPACE,
  user = SAMPLE_INBOX_USER,
  loading = false,
  empty = false,
  className,
  ref,
}: NotificationsInboxScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  /* Below --grid-breakpoint-sm (phones) controls are 40px and the filter is a Select. */
  const phone = useBelow("--grid-breakpoint-sm", "40rem");
  const [navOpen, setNavOpen] = useState(false);
  /* undefined until something opens: the arrival row, a click, or null from closing. */
  const [localSelected, setLocalSelected] = useState<string | null | undefined>(undefined);
  const [localFilter, setLocalFilter] = useState<NotificationsInboxFilter>("all");
  const [query, setQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  /* This visit's working copy: read flags, archived or snoozed rows, muted agents, decisions and replies. */
  const [readEdits, setReadEdits] = useState<Record<string, boolean>>({});
  const [removed, setRemoved] = useState<string[]>([]);
  const [muted, setMuted] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<Record<string, "approved" | "denied">>({});
  const [replies, setReplies] = useState<Record<string, NotificationsInboxComment[]>>({});
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<Note | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  const filter = filterProp ?? localFilter;

  const items = useMemo(
    () =>
      notificationsProp
        .filter((item) => !removed.includes(item.id))
        .map((item) => {
          const read = readEdits[item.id] ?? Boolean(item.read);
          const decision = decisions[item.id];
          const approval = item.approval && decision ? { ...item.approval, status: decision } : item.approval;
          const thread = item.thread || replies[item.id] ? [...(item.thread ?? []), ...(replies[item.id] ?? [])] : undefined;
          return { ...item, read, approval, thread };
        }),
    [notificationsProp, removed, readEdits, decisions, replies],
  );

  const caughtUp = empty || items.length === 0;
  const unread = items.filter((item) => !item.read).length;
  const waiting = items.filter(needsYou).length;
  const counts = Object.fromEntries(
    (Object.keys(FILTER_LABEL) as NotificationsInboxFilter[]).map((key) => [key, items.filter((item) => matchesFilter(item, key)).length]),
  ) as Record<NotificationsInboxFilter, number>;

  const needle = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      matchesFilter(item, filter) &&
      (!unreadOnly || !item.read) &&
      (!needle ||
        [item.title, item.preview, item.agent?.name, item.actor?.name].filter(Boolean).join(" ").toLowerCase().includes(needle)),
  );

  /* Open on arrival: left out, the first Needs you row (else the newest one shown) opens once, at every
     width. State only: it does not read the row or call onSelect. */
  const arrival = visible.find(needsYou)?.id ?? visible[0]?.id;
  if (selectedProp === undefined && localSelected === undefined && !loading && !caughtUp && arrival) {
    setLocalSelected(arrival);
  }
  const selectedId = selectedProp !== undefined ? selectedProp : (localSelected ?? arrival ?? null);
  const selected = caughtUp || loading ? null : (items.find((item) => item.id === selectedId) ?? null);

  function announce(title: string) {
    setNote((current) => ({ key: (current?.key ?? 0) + 1, title }));
  }

  function go(destination: NotificationsInboxDestination, detail?: NotificationsInboxNavigateDetail) {
    setNavOpen(false);
    onNavigate?.(destination, detail);
  }

  function select(id: string | null) {
    if (id) {
      const item = items.find((entry) => entry.id === id);
      /* Opening a notification reads it, quietly. */
      if (item && !item.read) {
        setReadEdits((current) => ({ ...current, [id]: true }));
        onAction?.("mark-read", id);
      }
    }
    setDraft("");
    setLocalSelected(id);
    onSelect?.(id);
  }

  function changeFilter(next: NotificationsInboxFilter) {
    setLocalFilter(next);
    onFilterChange?.(next);
  }

  function clearFilters() {
    changeFilter("all");
    setQuery("");
    setUnreadOnly(false);
  }

  /** Archive and Snooze take the row out; the next row opens in its place when it was open. */
  function takeOut(id: string) {
    const index = visible.findIndex((item) => item.id === id);
    const next = visible[index + 1] ?? visible[index - 1];
    setRemoved((current) => [...current, id]);
    if (selectedId === id) {
      if (narrow || !next) {
        setLocalSelected(null);
        onSelect?.(null);
      } else {
        select(next.id);
      }
    }
    /* Focus stays in the list: the next row, or the list itself. */
    window.requestAnimationFrame(() => {
      const row = next ? listRef.current?.querySelector<HTMLElement>(`[id$="-${CSS.escape(next.id)}"]`) : null;
      (row ?? listRef.current?.querySelector<HTMLElement>("[role=listbox], [role=list]"))?.focus();
    });
  }

  function act(action: NotificationsInboxAction, id?: string, value?: string) {
    const item = id ? items.find((entry) => entry.id === id) : undefined;
    if (action === "mark-all-read") {
      const ids = items.filter((entry) => !entry.read).map((entry) => entry.id);
      setReadEdits((current) => ({ ...current, ...Object.fromEntries(ids.map((key) => [key, true])) }));
      announce(ids.length === 1 ? "1 marked read" : `${ids.length} marked read`);
    } else if (!item || !id) {
      return;
    } else if (action === "mark-read" || action === "mark-unread") {
      setReadEdits((current) => ({ ...current, [id]: action === "mark-read" }));
      announce(action === "mark-read" ? "Marked read" : "Marked unread");
    } else if (action === "archive") {
      takeOut(id);
      announce("Archived");
    } else if (action === "snooze") {
      takeOut(id);
      announce("Snoozed until tomorrow");
    } else if (action === "mute-agent" && item.agent) {
      setMuted((current) => [...current, item.agent!.id]);
      announce(`Muted ${item.agent.name}`);
    } else if (action === "approve" || action === "deny") {
      setDecisions((current) => ({ ...current, [id]: action === "approve" ? "approved" : "denied" }));
      announce(action === "approve" ? "Approved" : "Denied");
    } else if (action === "reply") {
      const body = value?.trim();
      if (!body) return;
      setReplies((current) => ({
        ...current,
        [id]: [...(current[id] ?? []), { id: `${id}-reply-${(current[id]?.length ?? 0) + 1}`, author: SAMPLE_INBOX_ME, body, when: "Just now" }],
      }));
      setDraft("");
      announce("Reply sent");
    }
    onAction?.(action, id, value);
  }

  function menu(item: NotificationsInboxNotification): ListViewAction[] {
    const agentMuted = item.agent ? muted.includes(item.agent.id) : false;
    return [
      item.read ? { id: "mark-unread", label: "Mark unread", icon: Mail } : { id: "mark-read", label: "Mark read", icon: MailOpen },
      { id: "snooze", label: "Snooze until tomorrow", icon: Clock },
      ...(item.agent
        ? [{ id: "mute-agent", label: agentMuted ? `${item.agent.name} muted` : `Mute ${item.agent.name}`, icon: BellOff, disabled: agentMuted }]
        : []),
      { id: "archive", label: "Archive", icon: Archive },
    ];
  }

  /* ----- Header ----- */

  const subtitle = loading ? undefined : caughtUp ? "All caught up" : `${unread} unread · ${waiting} need${waiting === 1 ? "s" : ""} you`;

  const controlSize = phone ? "lg" : "md";
  const headerActions = (
    <div className={styles.headerActions}>
      {caughtUp && !loading ? null : (
        <span className={styles.markAll}>
          <Button
            appearance="outline"
            mode="neutral"
            size={controlSize}
            block={phone}
            iconStart={MailOpen}
            disabled={loading || unread === 0}
            onClick={() => act("mark-all-read")}
          >
            Mark all read
          </Button>
        </span>
      )}
      <IconButton
        icon={Settings}
        ariaLabel="Notification settings"
        appearance="ghost"
        mode="neutral"
        size={controlSize}
        onClick={() => go("settings", { section: "notifications" })}
      />
      {narrow ? (
        <IconButton
          icon={Menu}
          ariaLabel="Menu"
          appearance="ghost"
          mode="neutral"
          size={controlSize}
          aria-expanded={navOpen}
          onClick={() => setNavOpen(true)}
        />
      ) : null}
    </div>
  );

  /* ----- Filters ----- */

  const filterKeys = Object.keys(FILTER_LABEL) as NotificationsInboxFilter[];
  const filters = (
    <div className={styles.filters} role="search" aria-label="Filter notifications">
      {phone ? (
        <div className={styles.show}>
          <Select
            id={`${uid}-show`}
            size="lg"
            ariaLabel="Show"
            value={filter}
            onChange={(value) => changeFilter(value as NotificationsInboxFilter)}
            disabled={loading}
            options={filterKeys.map((value) => ({
              value,
              label: loading ? FILTER_LABEL[value] : `${FILTER_LABEL[value]} · ${counts[value]}`,
            }))}
          />
        </div>
      ) : (
        <div className={styles.segments}>
          <SegmentedControl
            size="sm"
            ariaLabel="Show"
            value={filter}
            onChange={(value) => changeFilter(value as NotificationsInboxFilter)}
            disabled={loading}
            items={filterKeys.map((value) => ({
              value,
              label: loading ? FILTER_LABEL[value] : `${FILTER_LABEL[value]} ${counts[value]}`,
            }))}
          />
        </div>
      )}
      <div className={styles.search}>
        <Input
          id={`${uid}-search`}
          type="search"
          size={phone ? "lg" : "sm"}
          iconStart={Search}
          ariaLabel="Search notifications"
          placeholder="Search notifications"
          value={query}
          onChange={setQuery}
          disabled={loading}
        />
      </div>
      <div className={styles.unread}>
        <Switch id={`${uid}-unread`} size="sm" label="Unread only" checked={unreadOnly} onChange={setUnreadOnly} disabled={loading} />
      </div>
    </div>
  );

  /* ----- List ----- */

  const rows: ListViewItem[] = visible.map((item) => {
    const kind = KIND[item.kind];
    const waits = needsYou(item);
    const person = item.kind === "mention" ? item.actor : undefined;
    return {
      id: item.id,
      group: waits ? "needs-you" : item.day,
      primary: item.title,
      /* Needs you leads the preview line, so truncation never clips the words. On phones the kind leads it
         too, in place of the Badge, so the title keeps its room. */
      secondary: [phone ? kind.label : null, waits ? "Needs you" : null, item.preview].filter(Boolean).join(" · "),
      /* The dot lane, the heavier title and "Unread" in the row name. */
      unread: !item.read,
      ...(person
        ? { name: person.name, src: person.src, avatarTone: person.tone }
        : { icon: item.kind === "system" && item.agent ? (item.agent.icon ?? Bot) : kind.icon, iconTone: kind.danger ? ("danger" as const) : undefined }),
      /* The time keeps one fixed lane (--listview-meta-width on the list wrapper) beside the kind Badge.
         On phones the row ends at the time: the kind leads the preview and the menu sits in the open row. */
      meta: item.time,
      metaKey: "time",
      ...(phone ? {} : { badge: kind.label, badgeTone: "neutral" as const, actions: menu(item) }),
      /* Below md the open row expands in place. */
      ...(narrow && selected?.id === item.id ? { detail: detailContent(item) } : {}),
    };
  });

  const waitingShown = visible.filter(needsYou).length;
  const groups = [{ id: "needs-you", label: `Needs you · ${waitingShown}` }, ...DAYS].filter((group) =>
    rows.some((row) => row.group === group.id),
  );

  const filteredEmpty = (
    <Empty
      kind="no-results"
      size="md"
      title="No notifications match"
      description={
        unreadOnly && !needle
          ? `Nothing unread in ${FILTER_LABEL[filter]}.`
          : needle
            ? `Nothing in ${FILTER_LABEL[filter]} matches “${query.trim()}”.`
            : `Nothing in ${FILTER_LABEL[filter]} right now.`
      }
      actions={
        <Button appearance="outline" mode="neutral" size="sm" onClick={clearFilters}>
          Clear filters
        </Button>
      }
    />
  );

  const list = loading ? (
    <Card flush>
      <Skeleton layout="list" lines={8} label="Loading notifications" />
    </Card>
  ) : visible.length === 0 ? (
    <Card>{filteredEmpty}</Card>
  ) : (
    <div ref={listRef} className={styles.list}>
      <Card flush>
        <ListView
          label={`Notifications, ${FILTER_LABEL[filter]}, Needs you first`}
          size="md"
          flush
          truncate="secondary"
          groups={groups}
          items={rows}
          {...(narrow
            ? {
                interaction: "drill" as const,
                /* The open notification takes the row's full width, not the copy column. */
                detailInset: "row" as const,
                expanded: selected ? [selected.id] : [],
                onOpen: (id: string) => select(selected?.id === id ? null : id),
              }
            : {
                selection: "single" as const,
                selected: selected ? [selected.id] : [],
                onSelectedChange: (ids: string[]) => {
                  if (ids[0]) select(ids[0]);
                },
              })}
          onAction={(id, action) => act(action as NotificationsInboxAction, id)}
        />
      </Card>
    </div>
  );

  /* ----- Detail ----- */

  function detailBody(item: NotificationsInboxNotification) {
    const kind = item.kind;
    if (kind === "approval" && item.approval) {
      return (
        <ApprovalCard
          eyebrow={
            <span className={styles.eyebrow}>
              {needsYou(item) ? (
                <span className={styles.eyebrowNeeds}>
                  <Hand size={16} aria-hidden />
                  Needs you
                </span>
              ) : null}
              <span className={styles.eyebrowMeta}>{`${item.agent?.name ?? workspace.name} · ${when(item)}`}</span>
            </span>
          }
          title={item.approval.title}
          description={item.approval.description}
          risk={item.approval.risk}
          facts={item.approval.facts}
          action={item.approval.action}
          status={item.approval.status}
          resolvedBy={decisions[item.id] ? "you" : undefined}
          resolvedAt={decisions[item.id] ? "Just now" : undefined}
          onApprove={() => act("approve", item.id)}
          onDeny={() => act("deny", item.id)}
        />
      );
    }
    if (kind === "failed-run" && item.run) {
      const run = item.run;
      return (
        <>
          <Alert variant="danger" title={run.step ? `Stopped at ${run.step}` : "The run stopped"}>
            {run.error}
          </Alert>
        </>
      );
    }
    if (kind === "plan" && item.plan) {
      const plan = item.plan;
      return (
        <>
          <p className={styles.text}>{plan.summary}</p>
          <ListView
            label="About the plan"
            size="xs"
            items={[
              { id: "steps", primary: "Steps", value: String(plan.steps) },
              ...(plan.risk ? [{ id: "risk", primary: "Risk", value: RISK_WORD[plan.risk] }] : []),
              ...(item.agent ? [{ id: "agent", primary: "Agent", value: item.agent.name }] : []),
            ]}
          />
        </>
      );
    }
    if (kind === "payment" && item.payment) {
      const payment = item.payment;
      return (
        <>
          <Alert variant="danger" title={`${money.format(payment.amount)} did not go through`}>
            {payment.reason}
          </Alert>
          <ListView
            label="About the payment"
            size="xs"
            items={[
              { id: "customer", primary: "Customer", value: payment.customer },
              { id: "invoice", primary: "Invoice", value: payment.invoice },
              { id: "amount", primary: "Amount", value: money.format(payment.amount) },
            ]}
          />
        </>
      );
    }
    if (kind === "mention") {
      return (
        <CommentThread
          title="Thread"
          label={`Reply to ${item.actor?.name ?? "the thread"}`}
          comments={toThread(item.thread ?? [])}
          currentUserId={SAMPLE_INBOX_ME.id}
          value={draft}
          onValueChange={setDraft}
          onSubmit={() => act("reply", item.id, draft)}
          placeholder={item.actor ? `Reply to ${item.actor.name}` : undefined}
        />
      );
    }
    return item.agent ? (
      <div className={styles.actions}>
        <Button appearance="outline" mode="neutral" size="sm" iconStart={item.agent.icon ?? Bot} onClick={() => go("agent", { agentId: item.agent!.id })}>
          {`Open ${item.agent.name}`}
        </Button>
      </div>
    ) : null;
  }

  /** Other notifications about the same thing: a drill ListView whose rows open them. Rows gone from the inbox drop out. */
  function relatedBlock(item: NotificationsInboxNotification) {
    const related = item.related;
    if (!related) return null;
    const found = related.items.flatMap((entry) => {
      const target = items.find((candidate) => candidate.id === entry.id);
      return target ? [{ entry, target }] : [];
    });
    if (found.length === 0) return null;
    const headingId = `${uid}-related`;
    return (
      <section className={styles.related} aria-labelledby={headingId}>
        <div className={styles.relatedHead}>
          <h3 id={headingId} className={styles.relatedTitle}>
            {related.title}
          </h3>
          <span className={styles.relatedCount}>{`${found.length} in your inbox`}</span>
        </div>
        <div className={styles.relatedList}>
          <ListView
            label={related.title}
            size="md"
            flush
            interaction="drill"
            onOpen={(id) => select(id)}
            items={found.map(({ entry, target }) => {
              const kind = KIND[target.kind];
              const person = target.kind === "mention" ? target.actor : undefined;
              return {
                id: entry.id,
                primary: entry.title,
                secondary: entry.detail,
                ...(person
                  ? { name: person.name, src: person.src, avatarTone: person.tone }
                  : { icon: kind.icon, iconTone: kind.danger ? ("danger" as const) : undefined }),
              };
            })}
          />
        </div>
      </section>
    );
  }

  /** The open notification's one verb, and the view's one solid primary (an approval has Approve in its card). */
  function primaryOf(item: NotificationsInboxNotification): { label: string; icon: KitIcon; onClick: () => void } | null {
    const run = item.run;
    const plan = item.plan;
    const payment = item.payment;
    if (item.kind === "failed-run" && run) return { label: "Open run", icon: ExternalLink, onClick: () => go("run", { runId: run.runId, agentId: item.agent?.id }) };
    if (item.kind === "plan" && plan) return { label: "Review plan", icon: ListChecks, onClick: () => go("plan", { planId: plan.planId, agentId: item.agent?.id }) };
    if (item.kind === "payment" && payment)
      return { label: `Open ${payment.customer}`, icon: Users, onClick: () => go("customer", { customerId: payment.customerId }) };
    return null;
  }

  /** The open notification's content: the ApprovalCard for an approval (asks once), else a byline, the body and the kind's detail; then related notifications and the one verb. */
  function detailContent(item: NotificationsInboxNotification) {
    const primary = primaryOf(item);
    const from = item.actor?.name ?? item.agent?.name ?? workspace.name;
    const asks = item.kind === "approval" && item.approval;
    return (
      <div className={styles.detailBody}>
        {asks ? null : <p className={styles.byline}>{`${from} · ${when(item)}`}</p>}
        {!asks && item.body ? <p className={styles.text}>{item.body}</p> : null}
        {detailBody(item)}
        {relatedBlock(item)}
        {primary || phone ? (
          <div className={styles.actions}>
            {primary ? (
              <Button appearance="solid" mode="primary" size={phone ? "lg" : "sm"} iconStart={primary.icon} onClick={primary.onClick}>
                {primary.label}
              </Button>
            ) : null}
            {phone ? moreMenu(item, "lg", "start") : null}
          </div>
        ) : null}
      </div>
    );
  }

  /** More actions for the open notification: the same actions as a row menu. It opens into the
      free space: end from the detail head's right-hand corner, start from the phone actions row. */
  function moreMenu(item: NotificationsInboxNotification, size: "sm" | "lg", align: "start" | "end" = "end") {
    return (
      <DropdownMenu
        iconStart="Ellipsis"
        ariaLabel={`More actions for ${item.title}`}
        appearance="outline"
        mode="neutral"
        size={size}
        align={align}
        onSelect={(action) => act(action as NotificationsInboxAction, item.id)}
        groups={[{ items: menu(item) }]}
      />
    );
  }

  /** At md and wider: the open notification beside the list, under its h2 and the More actions menu. */
  function detail(item: NotificationsInboxNotification) {
    return (
      <section className={styles.detail} aria-labelledby={`${uid}-detail`}>
        <header className={styles.detailHead}>
          <h2 id={`${uid}-detail`} className={styles.title}>
            {item.title}
          </h2>
          {moreMenu(item, "sm")}
        </header>
        {detailContent(item)}
      </section>
    );
  }

  const pane = loading ? (
    <Card>
      <Skeleton layout="card" lines={5} />
    </Card>
  ) : selected ? (
    <Card>{detail(selected)}</Card>
  ) : (
    <Card>
      <Empty
        kind="no-data"
        size="md"
        icon={Inbox}
        title="Pick a notification"
        description="Approvals, mentions and agent updates open here."
        actions={
          visible.length ? (
            <Button appearance="outline" mode="neutral" size="sm" onClick={() => select(visible[0].id)}>
              Open the newest
            </Button>
          ) : undefined
        }
      />
    </Card>
  );

  /* ----- Page ----- */

  let content;
  if (!loading && caughtUp) {
    content = (
      <div className={cx("layout-content", styles.body)}>
        <Empty
          kind="no-data"
          size="lg"
          icon={Inbox}
          title="You're all caught up"
          description="New approvals, mentions and agent updates show here."
          actions={
            <Button appearance="outline" mode="neutral" size="sm" iconStart={Settings} onClick={() => go("settings", { section: "notifications" })}>
              Notification settings
            </Button>
          }
        />
      </div>
    );
  } else {
    content = (
      <div className={cx("layout-content", styles.body)}>
        {filters}
        {narrow ? list : (
          <div className={cx("layout-split", styles.split)}>
            {list}
            <div className={styles.pane}>{pane}</div>
          </div>
        )}
      </div>
    );
  }

  const nav = (header: boolean) => (
    <AppNav
      label="App"
      workspace={workspace}
      groups={withBadge(NAV, "inbox", !loading && unread > 0 ? String(unread) : undefined)}
      active="inbox"
      onNavigate={(id) => go(id as NotificationsInboxDestination)}
      user={user}
      inDrawer={!header}
    />
  );

  return (
    <div
      ref={ref}
      {...nisthaAttr("notifications-inbox")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav(true)}
        <main className={cx("layout-canvas layout-canvas--sticky-header", styles.page)} aria-label="Inbox" aria-busy={loading || undefined}>
          <div className="layout-header">
            <PageHeader title="Inbox" subtitle={subtitle} actions={headerActions} />
          </div>
          {content}
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav(false)}
        </Drawer>
      ) : null}
      <Toast key={note?.key} open={note !== null} onClose={() => setNote(null)} title={note?.title ?? ""} status="success" size="sm" />
    </div>
  );
}
