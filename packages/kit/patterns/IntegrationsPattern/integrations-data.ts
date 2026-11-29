import type { DropdownMenuGroup } from "../../ui/DropdownMenu";
import type { IntegrationItem } from "../../ui/IntegrationPicker";
import type { SelectOption } from "../../ui/Select";
import type { SideNavGroup } from "../../ui/SideNav";

/** Northwind demo data for the integrations example. Replace it with your own providers and copy. */

export const PAGE = {
  product: "Northwind",
  title: "Integrations",
  note: "example providers",
  apiKeys: "API keys",
  request: "Request integration",
  account: { name: "Alex Morgan", secondary: "Billing admin", initials: "AM" },
  /** Where request replies go: the signed-in person's email. */
  email: "alex@northwind.example",
} as const;

export const NAV: SideNavGroup[] = [
  {
    label: "Billing",
    items: [
      { id: "overview", label: "Overview", icon: "House" },
      { id: "invoices", label: "Invoices", icon: "FileText" },
      { id: "customers", label: "Customers", icon: "User" },
      { id: "payments", label: "Payments", icon: "CreditCard" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "reports", label: "Reports", icon: "ChartLine" },
      { id: "integrations", label: "Integrations", icon: "Plug", active: true },
      { id: "settings", label: "Settings", icon: "Settings" },
    ],
  },
];

export const CATEGORIES = ["Payments", "Accounting", "CRM", "Alerts", "Identity", "Tax", "Data"];

/** The catalogue. Real provider names are examples: the page says so in its subtitle. */
export const INTEGRATIONS: IntegrationItem[] = [
  {
    id: "stripe",
    name: "Stripe",
    category: "Payments",
    icon: "CreditCard",
    status: "connected",
    meta: "Synced 4m ago",
    description: "Collects card and bank payments for 1,240 open invoices and posts payouts nightly.",
  },
  {
    id: "netsuite",
    name: "NetSuite",
    category: "Accounting",
    icon: "Layers",
    status: "connected",
    meta: "Synced 9m ago",
    description: "Posts issued invoices, credit memos and payments to the general ledger.",
  },
  {
    id: "salesforce",
    name: "Salesforce",
    category: "CRM",
    icon: "Cloud",
    status: "connected",
    meta: "Synced 2m ago",
    description: "Creates a draft invoice when an opportunity closes and syncs account owners.",
  },
  {
    id: "slack",
    name: "Slack",
    category: "Alerts",
    icon: "MessageSquare",
    status: "connected",
    meta: "Synced just now",
    description: "Posts failed payments and overdue invoices to #billing-alerts.",
  },
  {
    id: "okta",
    name: "Okta",
    category: "Identity",
    icon: "Shield",
    status: "connected",
    meta: "Synced 30m ago",
    description: "Single sign-on for 14 finance seats and syncs groups to Northwind roles.",
  },
  {
    id: "avalara",
    name: "Avalara",
    category: "Tax",
    icon: "ClipboardList",
    status: "connected",
    meta: "Synced 1h ago",
    description: "Calculates sales tax and VAT on every invoice line before it is issued.",
  },
  {
    id: "quickbooks",
    name: "QuickBooks",
    category: "Accounting",
    icon: "FileText",
    status: "available",
    tag: "Popular",
    meta: "Used by 1.4k teams",
    description: "Posts invoices and payments to QuickBooks Online for smaller entities.",
  },
  {
    id: "xero",
    name: "Xero",
    category: "Accounting",
    icon: "ChartBar",
    status: "available",
    meta: "Used by 860 teams",
    description: "Keeps invoices, contacts and payments in step with Xero.",
  },
  {
    id: "hubspot",
    name: "HubSpot",
    category: "CRM",
    icon: "Users",
    status: "available",
    tag: "Popular",
    meta: "Used by 2.1k teams",
    description: "Shows invoice status and balance on each HubSpot company record.",
  },
  {
    id: "teams",
    name: "Microsoft Teams",
    category: "Alerts",
    icon: "MessageCircle",
    status: "available",
    meta: "Used by 1.1k teams",
    description: "Sends payment alerts and a weekly collections digest to any channel.",
  },
  {
    id: "snowflake",
    name: "Snowflake",
    category: "Data",
    icon: "Database",
    status: "available",
    meta: "Used by 540 teams",
    description: "Exports invoices, payments and usage to your warehouse every hour.",
  },
  {
    id: "zendesk",
    name: "Zendesk",
    category: "Alerts",
    icon: "Inbox",
    status: "comingSoon",
    description: "Shows a customer's open invoices beside each support ticket.",
  },
];

/** The Needs attention view: Salesforce's last sync failed. */
export const ATTENTION_ID = "salesforce";

export function withAttention(items: IntegrationItem[]): IntegrationItem[] {
  return items.map((item) => (item.id === ATTENTION_ID ? { ...item, status: "attention", meta: "Sync failed 2h ago" } : item));
}

export const ATTENTION_ALERT = {
  title: "Salesforce stopped syncing",
  body: "Its access token expired 2 hours ago. 38 closed opportunities are waiting to become draft invoices.",
  action: "Reconnect",
} as const;

/** The tile menu of a connected integration. Pause turns into Resume while sync is paused. */
export function tileMenu(item: IntegrationItem): DropdownMenuGroup[] | undefined {
  if (item.status !== "connected" && item.status !== "attention") return undefined;
  return [
    {
      heading: item.name,
      items: [
        { id: "configure", label: "Configure", icon: "Settings" },
        { id: "sync", label: "Sync now", icon: "RefreshCw" },
        { id: "log", label: "View sync log", icon: "History" },
        item.paused ? { id: "resume", label: "Resume sync", icon: "Play" } : { id: "pause", label: "Pause sync", icon: "Pause" },
      ],
    },
    { items: [{ id: "disconnect", label: "Disconnect", icon: "Unplug", danger: true }] },
  ];
}

/* Connect dialog */

export const CONNECT = {
  title: (name: string) => `Connect ${name}`,
  description: (name: string) => `Give Northwind Billing access to a ${name} account.`,
  accountLabel: "Account",
  accountHint: "3 accounts · you are an owner",
  accessLegend: "Entity access",
  permissionsLegend: "What Northwind asks for",
  permissionsHint: "Required permissions can’t be turned off. You can change the rest later.",
  required: "Required",
  handoff: (name: string) => `You finish signing in on ${name}. Nothing syncs until you confirm there.`,
  cancel: "Cancel",
  continue: (name: string) => `Continue to ${name}`,
} as const;

export const CONNECT_ACCOUNTS: SelectOption[] = [
  { value: "us", label: "Northwind US · acct_1Nw…4F" },
  { value: "eu", label: "Northwind EU · acct_1Nw…9K" },
  { value: "uk", label: "Northwind UK · acct_1Nw…2B" },
];

export const ENTITIES: SelectOption[] = [
  { value: "us", label: "Northwind Inc." },
  { value: "ca", label: "Northwind Canada" },
  { value: "uk", label: "Northwind UK Ltd" },
  { value: "de", label: "Northwind GmbH" },
  { value: "fr", label: "Northwind SAS" },
  { value: "au", label: "Northwind Pty" },
  { value: "jp", label: "Northwind KK" },
  { value: "sg", label: "Northwind Pte" },
];

export const DEFAULT_ENTITIES = ["us", "ca", "uk"];

export function accessOptions(selected: string[]) {
  const count = ENTITIES.filter((entity) => selected.includes(entity.value)).length;
  return [
    { value: "all", label: "All entities", description: "Includes entities you add later" },
    {
      value: "selected",
      label: "Only selected entities",
      description: count ? `${count} of ${ENTITIES.length} selected` : `None of ${ENTITIES.length} selected yet`,
    },
  ];
}

export interface ConnectPermission {
  id: string;
  label: string;
  hint: string;
  required: boolean;
}

export const PERMISSIONS: ConnectPermission[] = [
  { id: "read", label: "Read customers and invoices", hint: "Match customers and keep balances in step", required: true },
  { id: "payments", label: "Read payments and payouts", hint: "Mark invoices paid when money arrives", required: true },
  { id: "refunds", label: "Issue refunds", hint: "Only refunds someone approves in Northwind", required: false },
  { id: "webhooks", label: "Receive payment webhooks", hint: "Updates arrive within seconds, not on the next sync", required: true },
];

/* Configure panel */

export const CONFIGURE = {
  description: (name: string) => `${name.toLowerCase()}.northwind.com · connected 12 Mar 2026`,
  tabsLabel: "Integration settings",
  mapping: "Mapping",
  rules: "Sync rules",
  activity: "Activity",
  activityCount: 48,
  recordsTitle: "Record mapping",
  recordsHint: "Where Northwind records land",
  addRule: "Add rule",
  statusTitle: "Invoice status",
  statusHint: "Northwind status → the status it gets there",
  rulesLegend: "Sync",
  rulesHint: "Changes apply when you save.",
  frequency: "Sync every",
  activityLabel: "Recent sync activity",
  disconnect: "Disconnect",
  cancel: "Cancel",
  save: "Save mapping",
} as const;

export const RECORD_TARGETS: SelectOption[] = [
  { value: "customer", label: "Customer" },
  { value: "invoice", label: "Invoice" },
  { value: "credit", label: "Credit memo" },
  { value: "payment", label: "Customer payment" },
  { value: "journal", label: "Journal entry" },
  { value: "skip", label: "Don’t sync" },
];

export const RECORDS = [
  { id: "customers", label: "Customers", target: "customer" },
  { id: "invoices", label: "Invoices", target: "invoice" },
  { id: "credits", label: "Credit notes", target: "credit" },
  { id: "payments", label: "Payments", target: "payment" },
  { id: "writeoffs", label: "Write-offs", target: "journal" },
];

export const STATUS_TARGETS: SelectOption[] = [
  { value: "open", label: "Open" },
  { value: "pending", label: "Pending approval" },
  { value: "paid", label: "Paid in full" },
  { value: "voided", label: "Voided" },
];

export const STATUSES = [
  { id: "open", label: "Open", tone: "info", target: "open" },
  { id: "overdue", label: "Overdue", tone: "warning", target: "open" },
  { id: "paid", label: "Paid", tone: "success", target: "paid" },
  { id: "void", label: "Void", tone: "neutral", target: "voided" },
] as const;

export const RULES = [
  { id: "create", label: "Create a record for each issued invoice", defaultChecked: true },
  { id: "close", label: "Close the record when the payment clears", defaultChecked: true },
  { id: "twoWay", label: "Two-way status sync", defaultChecked: true },
  { id: "memos", label: "Copy memos back to Northwind", defaultChecked: false },
];

export const FREQUENCIES: SelectOption[] = [
  { value: "15m", label: "15 minutes" },
  { value: "1h", label: "Hour" },
  { value: "1d", label: "Day" },
];

export const ACTIVITY = [
  { id: "a1", time: "09:42", event: "Posted 128 invoices", result: "Done", tone: "success" },
  { id: "a2", time: "09:42", event: "Posted 41 payments", result: "Done", tone: "success" },
  { id: "a3", time: "09:27", event: "Skipped INV-2207: no matching customer", result: "Skipped", tone: "warning" },
  { id: "a4", time: "09:12", event: "Posted 12 credit memos", result: "Done", tone: "success" },
  { id: "a5", time: "08:57", event: "Timed out reaching the ledger", result: "Failed", tone: "danger" },
  { id: "a6", time: "08:42", event: "Posted 96 invoices", result: "Done", tone: "success" },
] as const;

export const DISCONNECT = {
  title: (name: string) => `Disconnect ${name}?`,
  description: "Sync stops at once and the connection’s settings are removed.",
  consequences: ["Records already sent stay where they are.", "You can connect again later; the mapping starts fresh."],
  cancel: "Keep connected",
  action: "Disconnect",
} as const;

export const REQUEST = {
  title: "Request an integration",
  description: "Tell us which provider you need. We’ll email you when it’s ready.",
  nameLabel: "Provider",
  namePlaceholder: "e.g. Chargebee",
  nameError: "Enter the provider’s name.",
  reasonLabel: "What would you use it for?",
  reasonHint: "Helps us decide what to build first.",
  cancel: "Cancel",
  send: "Send request",
  sentTitle: "Request sent",
  sentDescription: (email: string) => `We’ll email you at ${email}.`,
  sentBody: (name: string) => `We’ll let you know when ${name} is ready. Requests from more teams move it up the list.`,
  sentAnnouncement: (name: string, email: string) => `Request sent for ${name}. We’ll email you at ${email}.`,
  done: "Done",
  /** A typed name that is already in the catalogue: the notice under the field, and its one action. */
  existing: {
    available: { title: (name: string) => `${name} is already available`, body: "Connect it now; there’s nothing to request.", action: "Connect" },
    connected: { title: (name: string) => `${name} is already connected`, body: "Change how it syncs in its settings.", action: "Configure" },
    comingSoon: { title: (name: string) => `${name} is coming soon`, body: "Send a request and we’ll email you when it’s ready.", action: null },
  },
} as const;

/** Lowercase letters and digits only, so "Quick Books" and "quickbooks" match. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** The catalogue item a typed provider name already names (by name or id), if any. */
export function findExisting(items: IntegrationItem[], typed: string): IntegrationItem | undefined {
  const needle = normalize(typed);
  if (!needle) return undefined;
  return items.find((item) => normalize(item.name) === needle || normalize(item.id) === needle);
}

/** Which notice a matched item gets: connected and attention both read as connected. */
export function existingKind(item: IntegrationItem): "available" | "connected" | "comingSoon" {
  if (item.status === "connected" || item.status === "attention") return "connected";
  return item.status === "comingSoon" ? "comingSoon" : "available";
}

export type IntegrationsTab = "mapping" | "rules" | "activity";
