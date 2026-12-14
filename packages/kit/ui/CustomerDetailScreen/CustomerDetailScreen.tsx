"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  Ban,
  Bot,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CircleSlash,
  CircleX,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Hourglass,
  LayoutGrid,
  Mail,
  Menu,
  Pause,
  Phone,
  Play,
  Plus,
  Send,
  StickyNote,
  Trash2,
  TrendingDown,
  TriangleAlert,
  Users,
  UserX,
} from "lucide-react";
import type { AgentsListStatus } from "../AgentsListScreen/AgentsListScreen.types";
import { Alert } from "../Alert";
import { AlertDialog } from "../AlertDialog";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import type { KitIcon } from "../Button/lucideName";
import { Card } from "../Card";
import { Divider } from "../Divider";
import { Drawer } from "../Drawer";
import { DropdownMenu } from "../DropdownMenu";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { Scorecard } from "../Scorecard";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { Skeleton } from "../Skeleton";
import { Table } from "../Table";
import type { TableColumn, TableRow, TableRowAction } from "../Table/Table.types";
import { Tabs } from "../Tabs";
import { Tag } from "../Tag";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import {
  SAMPLE_ACTIVITY,
  SAMPLE_CUSTOMER,
  SAMPLE_CUSTOMER_AGENTS,
  SAMPLE_CUSTOMER_USER,
  SAMPLE_CUSTOMER_WORKSPACE,
  SAMPLE_INVOICES,
  SAMPLE_SUBSCRIPTIONS,
} from "./customerDetail.sample";
import type {
  CustomerDetailAction,
  CustomerDetailActivityType,
  CustomerDetailCustomer,
  CustomerDetailDestination,
  CustomerDetailInvoice,
  CustomerDetailInvoiceStatus,
  CustomerDetailNavigateDetail,
  CustomerDetailScreenProps,
  CustomerDetailStatus,
  CustomerDetailSubscriptionStatus,
  CustomerDetailTab,
} from "./CustomerDetailScreen.types";
import styles from "./CustomerDetailScreen.module.css";

export type {
  CustomerDetailAction,
  CustomerDetailActivity,
  CustomerDetailActivityType,
  CustomerDetailAgent,
  CustomerDetailContact,
  CustomerDetailCustomer,
  CustomerDetailDestination,
  CustomerDetailInvoice,
  CustomerDetailInvoiceStatus,
  CustomerDetailNavigateDetail,
  CustomerDetailNote,
  CustomerDetailPerson,
  CustomerDetailScreenProps,
  CustomerDetailStatus,
  CustomerDetailSubscription,
  CustomerDetailSubscriptionStatus,
  CustomerDetailTab,
  CustomerDetailUser,
  CustomerDetailWorkspace,
} from "./CustomerDetailScreen.types";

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
    { id: "customers", label: "Customers", icon: Users },
    { id: "billing-menu", label: "Billing", icon: CreditCard, items: [
      { id: "invoices", label: "Invoices" },
      { id: "subscriptions", label: "Subscriptions" },
    ] },
    { id: "agents", label: "Agents", icon: Bot },
  ] },
];

type Look = { label: string; tone: BadgeTone; icon: KitIcon; outline?: boolean };

/** Status in words with a tone icon: never colour alone. */
const CUSTOMER_STATUS: Record<CustomerDetailStatus, Look> = {
  active: { label: "Active", tone: "success", icon: CircleCheck },
  "past-due": { label: "Past due", tone: "warning", icon: Clock },
  "churn-risk": { label: "Churn risk", tone: "warning", icon: TrendingDown },
};

const INVOICE_STATUS: Record<CustomerDetailInvoiceStatus, Look> = {
  paid: { label: "Paid", tone: "success", icon: CircleCheck },
  open: { label: "Open", tone: "info", icon: Clock },
  overdue: { label: "Overdue", tone: "danger", icon: CircleX },
  draft: { label: "Draft", tone: "neutral", icon: CircleDashed, outline: true },
  void: { label: "Void", tone: "neutral", icon: Ban },
};

const SUBSCRIPTION_STATUS: Record<CustomerDetailSubscriptionStatus, Look> = {
  active: { label: "Active", tone: "success", icon: CircleCheck },
  trialing: { label: "Trialing", tone: "info", icon: Hourglass },
  "past-due": { label: "Past due", tone: "warning", icon: Clock },
  canceled: { label: "Canceled", tone: "neutral", icon: CircleSlash },
};

/** The Agents list words, so an agent reads the same on both pages. */
const AGENT_STATUS: Record<AgentsListStatus, Look> = {
  active: { label: "Active", tone: "success", icon: CircleCheck },
  "needs-attention": { label: "Needs attention", tone: "warning", icon: TriangleAlert },
  paused: { label: "Paused", tone: "neutral", icon: CirclePause },
  draft: { label: "Draft", tone: "neutral", icon: CircleDashed, outline: true },
};

const ACTIVITY_ICON: Record<CustomerDetailActivityType, KitIcon> = {
  payment: CreditCard,
  "payment-failed": CircleX,
  email: Mail,
  agent: Bot,
  invoice: FileText,
  note: StickyNote,
};

const TABS: { id: CustomerDetailTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "invoices", label: "Invoices" },
  { id: "subscriptions", label: "Subscriptions" },
  { id: "activity", label: "Activity" },
  { id: "agents", label: "Agents" },
];

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const wholeMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** 70 and up is Good, 40 to 69 Fair, under 40 At risk. */
function healthWord(health: number) {
  if (health >= 70) return "Good";
  if (health >= 40) return "Fair";
  return "At risk";
}

/** "In 37 days" from a day count; nothing for a date already past. */
function daysLeftWords(days: number | undefined) {
  if (days === undefined || days < 0) return undefined;
  if (days === 0) return "Today";
  return `In ${plural(days, "day")}`;
}

function StatusBadge({ look }: { look: Look }) {
  return (
    <Badge tone={look.tone} icon={look.icon} appearance={look.outline ? "outline" : "soft"} size="sm">
      {look.label}
    </Badge>
  );
}

function invoiceMenu(invoice: CustomerDetailInvoice): { id: CustomerDetailAction; label: string; icon: KitIcon; danger?: boolean }[] {
  const unpaid = invoice.status === "open" || invoice.status === "overdue";
  return [
    { id: "view-invoice", label: "View", icon: Eye },
    { id: "download-invoice", label: "Download PDF", icon: Download },
    ...(unpaid ? [{ id: "send-reminder" as const, label: "Send reminder", icon: Send }] : []),
    ...(unpaid || invoice.status === "draft" ? [{ id: "void-invoice" as const, label: "Void", icon: Ban, danger: true }] : []),
  ];
}

/**
 * Screen: one customer on one page. An app SideNav (Customers active; in a Drawer below
 * --grid-breakpoint-md), a PageHeader with the Customers breadcrumb, the customer's square Avatar,
 * the plan and status Badges, Email, Run agent and a row menu (Pause billing, Export, Delete), four
 * Scorecards (MRR, Balance due, Lifetime value, Health score), then Overview, Invoices,
 * Subscriptions, Activity and Agents tabs across the page, each panel beside a rail: one Account Card (owner, next renewal,
 * tags, quick actions), Contacts and Notes. Overview opens with the story of the oldest overdue
 * invoice (why it is late and what is in motion), then Recent activity and Billing details. A past-due
 * account gets a page warning Alert on every other tab. The rail moves under the tabs below
 * --grid-breakpoint-md; Invoices become cards below --grid-breakpoint-sm. Renders its own `<main>`;
 * loading and not found are built in.
 */
export function CustomerDetailScreen({
  customer: customerProp,
  invoices = SAMPLE_INVOICES,
  subscriptions = SAMPLE_SUBSCRIPTIONS,
  activity = SAMPLE_ACTIVITY,
  agents = SAMPLE_CUSTOMER_AGENTS,
  tab: tabProp,
  onTabChange,
  onAction,
  onNavigate,
  workspace = SAMPLE_CUSTOMER_WORKSPACE,
  user = SAMPLE_CUSTOMER_USER,
  loading = false,
  className,
  ref,
}: CustomerDetailScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const cards = useBelow("--grid-breakpoint-sm", "40rem");
  const [navOpen, setNavOpen] = useState(false);
  const [localTab, setLocalTab] = useState<CustomerDetailTab>("overview");
  const [billingPaused, setBillingPaused] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  /* Left out: the sample. null: Not found. */
  const customer: CustomerDetailCustomer | null = customerProp === undefined ? SAMPLE_CUSTOMER : customerProp;
  const tab = tabProp ?? localTab;
  const notFound = !loading && customer === null;

  const overdue = invoices.filter((invoice) => invoice.status === "overdue");
  const overdueTotal = overdue.reduce((sum, invoice) => sum + invoice.amount, 0);
  const oldest = [...overdue].sort((a, b) => a.dueAt - b.dueAt)[0];
  const billingContact = customer?.contacts?.find((contact) => contact.billing);

  /* The story: the oldest overdue invoice's own rows (oldest first, never notes), then its next step. */
  const storySteps = oldest
    ? activity.filter((item) => item.invoiceId === oldest.id && item.type !== "note").reverse()
    : [];
  const storyIds = new Set(storySteps.map((item) => item.id));
  const recent = activity.filter((item) => !storyIds.has(item.id) && item.type !== "note").slice(0, 3);

  function go(destination: CustomerDetailDestination, detail?: CustomerDetailNavigateDetail) {
    setNavOpen(false);
    onNavigate?.(destination, detail);
  }

  function changeTab(next: CustomerDetailTab) {
    setLocalTab(next);
    onTabChange?.(next);
  }

  function act(action: CustomerDetailAction, id?: string) {
    if (action === "delete") {
      setConfirmDelete(true);
      return;
    }
    if (action === "pause-billing") setBillingPaused(true);
    if (action === "resume-billing") setBillingPaused(false);
    onAction?.(action, id);
  }

  /* ----- Header ----- */

  const navButton = narrow ? (
    <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
  ) : null;

  const subtitle =
    customer && !loading ? (
      <span className={styles.subtitle}>
        <Badge tone="neutral" size="sm">
          {customer.plan}
        </Badge>
        <StatusBadge look={CUSTOMER_STATUS[customer.status]} />
        {billingPaused ? (
          <Badge tone="neutral" appearance="outline" icon={CirclePause} size="sm">
            Billing paused
          </Badge>
        ) : null}
        <span>Customer since {customer.since}</span>
      </span>
    ) : undefined;

  const headerActions = (
    <>
      {navButton}
      {customer && !notFound ? (
        <>
          <Button appearance="outline" mode="neutral" iconStart={Mail} disabled={loading} onClick={() => act("email")}>
            Email
          </Button>
          <Button appearance="solid" mode="primary" iconStart={Play} disabled={loading} onClick={() => act("run-agent")}>
            Run agent
          </Button>
          <DropdownMenu
            iconStart="Ellipsis"
            ariaLabel={`More actions for ${customer.name}`}
            appearance="outline"
            mode="neutral"
            align="end"
            disabled={loading}
            onSelect={(id) => act(id as CustomerDetailAction)}
            groups={[
              {
                items: [
                  billingPaused
                    ? { id: "resume-billing", label: "Resume billing", icon: Play }
                    : { id: "pause-billing", label: "Pause billing", icon: Pause },
                  { id: "export", label: "Export", icon: Download },
                ],
              },
              { items: [{ id: "delete", label: "Delete customer", icon: Trash2, danger: true }] },
            ]}
          />
        </>
      ) : null}
    </>
  );

  const title = notFound ? "Customer not found" : (customer?.name ?? "Customer");

  const header = (
    <div className="layout-header">
      <PageHeader
        breadcrumbs={[{ label: "Customers", onClick: () => go("customers") }, { label: notFound ? "Not found" : title }]}
        avatar={customer && !notFound ? { name: customer.name, initials: customer.initials, src: customer.src, shape: "square" } : undefined}
        title={title}
        subtitle={subtitle}
        actions={headerActions}
      />
    </div>
  );

  /* ----- Summary ----- */

  const summary = customer ? (
    <div className="layout-metrics">
      <Scorecard
        fill
        label="MRR"
        value={wholeMoney.format(customer.mrr)}
        delta={customer.mrrChange === undefined ? undefined : `${customer.mrrChange > 0 ? "+" : ""}${customer.mrrChange}%`}
        trend={customer.mrrChange === undefined ? undefined : customer.mrrChange > 0 ? "up" : customer.mrrChange < 0 ? "down" : "flat"}
        goodWhen="up"
        hint="vs last month"
      />
      <Scorecard
        fill
        label="Balance due"
        value={money.format(customer.balanceDue)}
        hint={overdue.length ? `${money.format(overdueTotal)} overdue · ${plural(overdue.length, "invoice")}` : "Nothing overdue"}
      />
      <Scorecard
        fill
        label="Lifetime value"
        value={wholeMoney.format(customer.lifetimeValue)}
        hint={customer.tenure ? `${customer.tenure} as a customer` : `Since ${customer.since}`}
      />
      <Scorecard
        fill
        label="Health score"
        value={`${customer.health}`}
        meter={{ value: customer.health, max: 100, label: healthWord(customer.health), direction: "higher" }}
      />
    </div>
  ) : null;

  /* ----- Tabs ----- */

  /* The Overview story already tells a past-due account's oldest overdue invoice, so the page Alert
     shows on the other tabs, or on Overview when there is no overdue invoice to tell. */
  const pastDueAlert =
    customer?.status === "past-due" && (tab !== "overview" || !oldest) ? (
      <Alert
        variant="warning"
        placement="page"
        title={`${customer.name} is past due`}
        action={{ label: "View invoices", appearance: "outline", onClick: () => changeTab("invoices") }}
        secondaryAction={
          billingContact ? { label: `Email ${billingContact.name}`, onClick: () => act("email-contact", billingContact.id) } : undefined
        }
      >
        {overdue.length
          ? `${money.format(overdueTotal)} is overdue across ${plural(overdue.length, "invoice")}${oldest?.late ? `, the oldest ${oldest.late}` : ""}.`
          : `${money.format(customer.balanceDue)} is overdue.`}
      </Alert>
    ) : null;

  const contactsCard = customer ? (
    <Card title="Contacts" headingLevel={2} size="sm">
      {customer.contacts?.length ? (
        <ListView
          label={`Contacts at ${customer.name}`}
          size="sm"
          truncate="secondary"
          items={customer.contacts.map((contact) => ({
            id: contact.id,
            primary: contact.name,
            secondary: [contact.role, contact.email, contact.phone].filter(Boolean).join(" · "),
            name: contact.name,
            src: contact.src,
            avatarTone: contact.tone,
            badge: contact.billing ? "Billing" : undefined,
            badgeTone: "neutral",
            actions: contact.email ? [{ id: "email-contact", label: "Email", icon: Mail, actionLabel: `Email ${contact.name}` }] : undefined,
          }))}
          onAction={(id, actionId) => act(actionId as CustomerDetailAction, id)}
        />
      ) : (
        <Empty kind="no-data" size="sm" title="No contacts yet." />
      )}
    </Card>
  ) : null;

  const notesCard = customer ? (
    <Card
      title="Notes"
      headingLevel={2}
      size="sm"
      headerAction={{ label: "Add note", iconStart: Plus, appearance: "outline", mode: "neutral", onClick: () => act("add-note") }}
    >
      <ListView
        label={`Notes on ${customer.name}`}
        size="sm"
        items={(customer.notes ?? []).map((note) => ({
          id: note.id,
          primary: note.author.name,
          secondary: note.body,
          name: note.author.name,
          src: note.author.src,
          avatarTone: note.author.tone,
          meta: note.when,
        }))}
        empty={{ title: "No notes yet." }}
      />
    </Card>
  ) : null;

  /* Wide, a step's source and time sit at the row end; below --grid-breakpoint-sm the inset list is
     narrow, so they go on the wrapping line under the title. */
  const stepLine = (text: string) => (cards ? { secondary: text } : { meta: text });

  const storyDetail =
    oldest && (storySteps.length || oldest.next) ? (
      <ListView
        label={`What happened on ${oldest.number} and what is next`}
        size="xs"
        flush
        items={[
          ...storySteps.map((item) => ({
            id: item.id,
            primary: item.title,
            icon: ACTIVITY_ICON[item.type],
            iconTone: item.type === "payment-failed" ? ("danger" as const) : undefined,
            ...stepLine([item.actor, `${item.day} ${item.when}`].filter(Boolean).join(" · ")),
          })),
          ...(oldest.next
            ? [{
                  id: "next",
                  primary: `Next: ${oldest.next.title}`,
                  icon: CircleDashed,
                  ...stepLine([oldest.next.actor, oldest.next.when].filter(Boolean).join(" · ")),
                }]
            : []),
        ]}
      />
    ) : undefined;

  const story =
    customer && oldest ? (
      <Alert
        variant="warning"
        placement="page"
        title={`${oldest.number} is ${oldest.late ?? "overdue"} · ${money.format(oldest.amount)}`}
        detail={storyDetail}
        action={
          billingContact
            ? { label: `Email ${billingContact.name}`, icon: Mail, appearance: "outline", onClick: () => act("email-contact", billingContact.id) }
            : undefined
        }
        secondaryAction={
          overdue.length > 1
            ? { label: "View invoices", onClick: () => changeTab("invoices") }
            : { label: `View ${oldest.number}`, onClick: () => act("view-invoice", oldest.id) }
        }
      >
        {oldest.cause ?? (overdue.length > 1 ? `${money.format(overdueTotal)} is overdue across ${plural(overdue.length, "invoice")}.` : undefined)}
      </Alert>
    ) : null;

  const overview = customer ? (
    <div className={styles.stack}>
      {story}
      <Card
        title="Recent activity"
        headingLevel={2}
        size="sm"
        headerAction={{ label: "All activity", appearance: "ghost", mode: "neutral", onClick: () => changeTab("activity") }}
      >
        <ListView
          label={`Recent activity for ${customer.name}`}
          size="sm"
          flush
          items={recent.map((item) => ({
            id: item.id,
            primary: item.title,
            secondary: [item.detail, item.actor].filter(Boolean).join(" · ") || undefined,
            icon: ACTIVITY_ICON[item.type],
            iconTone: item.type === "payment-failed" ? "danger" : undefined,
            meta: `${item.day} ${item.when}`,
          }))}
          empty={{ title: "No activity yet." }}
        />
      </Card>
      <Card title="Billing details" headingLevel={2} size="sm">
        <ListView
          label={`Billing details for ${customer.name}`}
          size="xs"
          flush
          items={(
            [
              ["address", "Bill to", customer.billing?.address],
              ["payment", "Payment method", customer.billing?.paymentMethod],
              ["terms", "Terms", customer.billing?.terms],
              ["currency", "Currency", customer.billing?.currency],
              ["tax", "Tax ID", customer.billing?.taxId],
            ] as const
          )
            .filter(([, , value]) => Boolean(value))
            /* Below --grid-breakpoint-sm the value goes under its label, so a long address wraps. */
            .map(([id, label, value]) => (cards ? { id, primary: label, secondary: value as string } : { id, primary: label, value: value as string }))}
          empty={{ title: "No billing details yet." }}
        />
      </Card>
    </div>
  ) : null;

  const invoiceColumns: TableColumn[] = [
    { key: "number", header: "Invoice", sortable: true, sortValue: (row) => row.__number as string },
    { key: "date", header: "Issued", sortable: true, sortValue: (row) => row.__at as number },
    { key: "amount", header: "Amount", numeric: true, sortable: true, sortValue: (row) => row.__amount as number },
    { key: "status", header: "Status" },
    { key: "due", header: "Due", sortable: true, sortValue: (row) => row.__dueAt as number },
  ];

  const invoiceRows: TableRow[] = invoices.map((invoice) => ({
    number: invoice.number,
    date: invoice.date,
    amount: money.format(invoice.amount),
    status: <StatusBadge look={INVOICE_STATUS[invoice.status]} />,
    due: invoice.late ? (
      <span className={styles.due}>
        <span>{invoice.due}</span>
        <span className={styles.late}>{invoice.late}</span>
      </span>
    ) : (
      invoice.due
    ),
    __id: invoice.id,
    __number: invoice.number,
    __at: invoice.at,
    __amount: invoice.amount,
    __dueAt: invoice.dueAt,
  }));

  const invoiceActions = (row: TableRow): TableRowAction[] => {
    const invoice = invoices.find((item) => item.id === row.__id);
    if (!invoice) return [];
    return invoiceMenu(invoice).map((item) => ({
      label: item.label,
      icon: item.icon,
      mode: item.danger ? "danger" : undefined,
      onClick: () => act(item.id, invoice.id),
    }));
  };

  const invoiceCaption = customer ? `Invoices for ${customer.name}, newest first. ${plural(invoices.length, "invoice")}.` : "Invoices";

  const invoiceCards: ListViewItem[] = invoices.map((invoice) => {
    const look = INVOICE_STATUS[invoice.status];
    return {
      id: invoice.id,
      primary: invoice.number,
      secondary: `Due ${invoice.due}`,
      value: money.format(invoice.amount),
      badge: look.label,
      badgeTone: look.tone,
      note: invoice.late,
      noteTone: invoice.late ? "danger" : undefined,
      /* The card itself opens the invoice (drill), so View stays out of its menu. */
      actions: invoiceMenu(invoice)
        .filter((item) => item.id !== "view-invoice")
        .map((item) => ({ id: item.id, label: item.label, icon: item.icon, danger: item.danger, actionLabel: `${item.label} ${invoice.number}` })),
    };
  });

  const invoicesPanel = invoices.length ? (
    cards ? (
      <ListView
        label={invoiceCaption}
        items={invoiceCards}
        size="lg"
        interaction="drill"
        onOpen={(id) => act("view-invoice", id)}
        onAction={(id, actionId) => act(actionId as CustomerDetailAction, id)}
      />
    ) : (
      <div className={styles.table}>
        <Table columns={invoiceColumns} rows={invoiceRows} rowActions={invoiceActions} caption={invoiceCaption} />
      </div>
    )
  ) : (
    <Empty kind="no-data" size="md" outlined title="No invoices yet" description="Invoices show here once you bill this customer." />
  );

  const subscriptionsPanel = subscriptions.length ? (
    <div className={cx("layout-split", styles.plans)}>
      {subscriptions.map((subscription) => {
        const look = SUBSCRIPTION_STATUS[subscription.status];
        const renewLabel =
          subscription.status === "trialing" ? "Trial ends" : subscription.status === "canceled" ? "Ends" : "Renews";
        return (
          <Card key={subscription.id} title={subscription.plan} headingLevel={2} size="sm" badge={<StatusBadge look={look} />}>
            <ListView
              label={`${subscription.plan} details`}
              size="xs"
              items={[
                { id: "seats", primary: "Seats", value: String(subscription.seats) },
                { id: "price", primary: "Price", value: `${money.format(subscription.price)} / ${subscription.interval}` },
                { id: "renews", primary: renewLabel, value: subscription.renews },
              ]}
            />
          </Card>
        );
      })}
    </div>
  ) : (
    <Empty kind="no-data" size="md" outlined title="No subscriptions" description="This customer has no plan right now." />
  );

  const days = Array.from(new Set(activity.map((item) => item.day)));
  const activityPanel = (
    <Card title="Activity" headingLevel={2} size="sm">
      <ListView
        label={customer ? `Activity for ${customer.name}, newest first` : "Activity"}
        size="sm"
        groups={days.map((name) => ({ id: name, label: name }))}
        items={activity.map((item) => ({
          id: item.id,
          group: item.day,
          primary: item.title,
          secondary: [item.detail, item.actor].filter(Boolean).join(" · ") || undefined,
          icon: ACTIVITY_ICON[item.type],
          iconTone: item.type === "payment-failed" ? "danger" : undefined,
          meta: item.when,
        }))}
        empty={{ title: "No activity yet." }}
      />
    </Card>
  );

  const agentsPanel = (
    <Card title="Agents on this account" headingLevel={2} size="sm">
      <ListView
        label={customer ? `Agents that work on ${customer.name}` : "Agents"}
        size="sm"
        items={agents.map((agent) => {
          const look = AGENT_STATUS[agent.status];
          return {
            id: agent.id,
            primary: agent.name,
            secondary: agent.lastAction ? agent.lastAction.text : "No action yet",
            meta: agent.lastAction?.when,
            icon: agent.icon ?? Bot,
            badge: look.label,
            badgeTone: look.tone,
            actions: [
              ...(agent.lastAction?.runId ? [{ id: "run", label: "View run", icon: Eye, actionLabel: `View run of ${agent.name}` }] : []),
              { id: "agent", label: "Open agent", icon: Bot, actionLabel: `Open ${agent.name}` },
            ],
          };
        })}
        onAction={(id, actionId) => {
          const agent = agents.find((item) => item.id === id);
          if (!agent) return;
          if (actionId === "run") go("run", { agentId: agent.id, runId: agent.lastAction?.runId });
          else go("agent", { agentId: agent.id });
        }}
        empty={{ title: "No agents work on this customer.", description: "Agents show here once one acts on this account." }}
      />
    </Card>
  );

  const panels: Record<CustomerDetailTab, ReactNode> = {
    overview,
    invoices: invoicesPanel,
    subscriptions: subscriptionsPanel,
    activity: activityPanel,
    agents: agentsPanel,
  };

  /* ----- Rail ----- */

  const renewalIn = daysLeftWords(customer?.nextRenewal?.daysLeft);

  const rail = customer ? (
    <aside className={styles.rail} aria-label="Account">
      <Card title="Account" headingLevel={2} size="sm">
        <div className={styles.account}>
          <ListView
            label={`Account owner of ${customer.name}`}
            size="xs"
            truncate="secondary"
            items={[
              {
                id: "owner",
                primary: customer.owner.name,
                secondary: ["Account owner", customer.owner.email].filter(Boolean).join(" · "),
                name: customer.owner.name,
                src: customer.owner.src,
                avatarTone: customer.owner.tone,
              },
            ]}
          />
          {customer.nextRenewal ? (
            <>
              <Divider tone="faint" />
              <div className={styles.part}>
                <h3 className={styles.partLabel}>
                  Next renewal
                </h3>
                <ListView
                  label="Next renewal"
                  size="xs"
                  items={[
                    {
                      id: "renewal",
                      primary: `${customer.nextRenewal.date} · ${customer.plan}`,
                      secondary: renewalIn,
                      value: money.format(customer.nextRenewal.amount),
                    },
                  ]}
                />
              </div>
            </>
          ) : null}
          {customer.tags?.length ? (
            <>
              <Divider tone="faint" />
              <div className={styles.part}>
                <h3 className={styles.partLabel}>
                  Tags
                </h3>
                <ul className={styles.tags} aria-label={`Tags on ${customer.name}`}>
                  {customer.tags.map((tag) => (
                    <li key={tag}>
                      <Tag size="sm">{tag}</Tag>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : null}
          <Divider tone="faint" />
          <div className={styles.part}>
            <h3 className={styles.partLabel}>
              Quick actions
            </h3>
            <div className={styles.quick}>
              <Button appearance="outline" mode="neutral" size="sm" iconStart={FileText} onClick={() => act("create-invoice")}>
                Create invoice
              </Button>
              <Button appearance="outline" mode="neutral" size="sm" iconStart={Send} onClick={() => act("send-statement")}>
                Send statement
              </Button>
              <Button appearance="outline" mode="neutral" size="sm" iconStart={Phone} onClick={() => act("log-call")}>
                Log call
              </Button>
            </div>
          </div>
        </div>
      </Card>
      {contactsCard}
      {notesCard}
    </aside>
  ) : null;

  /* ----- Page ----- */

  let body;
  if (loading) {
    body = (
      <>
        <div className="layout-metrics">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} layout="card" lines={2} label={key === 0 ? "Loading the summary" : undefined} />
          ))}
        </div>
        <div className={cx("layout-split--primary", styles.split)}>
          <Skeleton layout="list" lines={5} label="Loading the customer" />
          <Skeleton layout="card" lines={4} />
        </div>
      </>
    );
  } else if (notFound || !customer) {
    body = (
      <Empty
        kind="no-results"
        size="lg"
        icon={UserX}
        title="We can't find this customer"
        description="It may have been deleted or merged, or the link is out of date."
        actions={
          <Button appearance="outline" mode="neutral" size="sm" onClick={() => go("customers")}>
            Back to customers
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        {pastDueAlert}
        {summary}
        <div className={styles.tabs}>
          <Tabs
            ariaLabel={`${customer.name} sections`}
            size="md"
            overflow="scroll"
            value={tab}
            onChange={(id) => changeTab(id as CustomerDetailTab)}
            items={TABS.map((item) => ({
              id: item.id,
              label: item.label,
              count: item.id === "invoices" ? invoices.length : undefined,
              /* The tab list runs the full width; under it the panel sits beside the rail, which only the
                 open panel renders, so hidden panels never hold a second Account aside. */
              content: (
                <div className={cx("layout-split--primary", styles.split)}>
                  <div className={styles.panel}>{panels[item.id]}</div>
                  {item.id === tab ? rail : null}
                </div>
              ),
            }))}
          />
        </div>
      </>
    );
  }

  return (
    <div
      ref={ref}
      {...nisthaAttr("customer-detail")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : (
          <AppNav
            label="App"
            workspace={workspace}
            groups={withBadge(NAV, "invoices", overdue.length ? String(overdue.length) : undefined)}
            active="customers"
            onNavigate={(id) => go(id as CustomerDetailDestination)}
            user={user}
          />
        )}
        <main
          className={cx("layout-canvas layout-canvas--sticky-header", styles.page)}
          aria-label={notFound ? "Customer not found" : (customer?.name ?? "Customer")}
          aria-busy={loading || undefined}
        >
          {header}
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          <AppNav
            label="App"
            workspace={workspace}
            groups={withBadge(NAV, "invoices", overdue.length ? String(overdue.length) : undefined)}
            active="customers"
            onNavigate={(id) => go(id as CustomerDetailDestination)}
            user={user}
            inDrawer
          />
        </Drawer>
      ) : null}
      <AlertDialog
        open={confirmDelete}
        tone="danger"
        title={customer ? `Delete ${customer.name}?` : "Delete customer?"}
        description="The customer, their contacts and notes are removed. Paid invoices stay in Invoices for your records."
        actionLabel="Delete customer"
        actionVariant="danger"
        onCancel={() => setConfirmDelete(false)}
        onAction={() => {
          setConfirmDelete(false);
          onAction?.("delete");
        }}
      />
    </div>
  );
}
