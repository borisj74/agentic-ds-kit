import type { IntegrationItem } from "../../ui/IntegrationPicker";
import type { SelectOption } from "../../ui/Select";
import type { SideNavGroup } from "../../ui/SideNav";

/** Northwind demo data for the integrations example. Replace it with your own providers and copy. */

export const PAGE = {
  product: "Northwind",
  title: "Integrations",
  subtitle: "The tools Northwind bills, collects and alerts through · example providers",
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

/** Add an app's category filter, in this order. */
export const CATEGORIES = ["Payments", "Sales", "Messaging", "Identity", "Data"];

/**
 * The catalogue. Connected apps (connected or attention) list first in their own Section; the rest fill Add an
 * app. For a connected app, description is what it does here and the account it reaches, and meta is its sync.
 * Real provider names are examples: the page says so in its subtitle.
 */
export const INTEGRATIONS: IntegrationItem[] = [
  {
    id: "slack",
    name: "Slack",
    category: "Messaging",
    icon: "MessageSquare",
    status: "connected",
    description: "Alerts · #billing-ops · posts failed payments and overdue invoices",
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Payments",
    icon: "CreditCard",
    status: "connected",
    meta: "synced 09:42 · next 09:57",
    description: "Payments · Northwind Inc. · live mode · account ending 4F2K",
  },
  {
    id: "shopify",
    name: "Shopify",
    category: "Sales",
    icon: "ShoppingBag",
    status: "connected",
    meta: "synced 08:00 · hourly",
    description: "Store · orders become invoices · northwind-studio.myshopify.com",
  },
  {
    id: "paypal",
    name: "PayPal",
    category: "Payments",
    icon: "Wallet",
    status: "available",
    tag: "Popular",
    meta: "Used by 2.1k teams",
    publisher: "PayPal",
    description: "Adds a PayPal button to the invoice payment page.",
    about: "Adds a PayPal button to every invoice payment page. Paid invoices are marked paid in Northwind as soon as PayPal confirms.",
  },
  {
    id: "salesforce",
    name: "Salesforce",
    category: "Sales",
    icon: "Cloud",
    status: "available",
    meta: "Used by 1.8k teams",
    description: "Creates a draft invoice when an opportunity closes.",
  },
  {
    id: "twilio",
    name: "Twilio",
    category: "Messaging",
    icon: "MessageCircle",
    status: "available",
    meta: "Used by 640 teams",
    description: "Texts payment reminders before and after the due date.",
  },
  {
    id: "teams",
    name: "Microsoft Teams",
    category: "Messaging",
    icon: "Users",
    status: "available",
    meta: "Used by 1.1k teams",
    description: "Posts payment alerts and a weekly collections digest to a channel.",
  },
  {
    id: "gmail",
    name: "Gmail",
    category: "Messaging",
    icon: "Mail",
    status: "available",
    tag: "Popular",
    meta: "Used by 3.2k teams",
    description: "Sends invoices and reminders from your own address.",
  },
  {
    id: "auth0",
    name: "Auth0",
    category: "Identity",
    icon: "Shield",
    status: "available",
    meta: "Used by 420 teams",
    description: "Single sign-on for finance seats; maps groups to roles.",
  },
  {
    id: "sheets",
    name: "Google Sheets",
    category: "Data",
    icon: "Sheet",
    status: "available",
    meta: "Used by 1.6k teams",
    description: "Exports invoices and payments to a sheet every hour.",
  },
  {
    id: "notion",
    name: "Notion",
    category: "Data",
    icon: "FileText",
    status: "available",
    meta: "Used by 380 teams",
    description: "Keeps a page of open invoices for each customer.",
  },
  {
    id: "discord",
    name: "Discord",
    category: "Messaging",
    icon: "MessagesSquare",
    status: "comingSoon",
    description: "Posts payment alerts to a server channel.",
  },
];

/** The connected row's shorter line for a narrow page. */
export const CONNECTED_SHORT: Record<string, string> = {
  slack: "Alerts · #billing-ops",
  stripe: "Payments · live mode · account ending 4F2K",
  shopify: "Store · orders become invoices",
};

/** The default view: Slack's access ran out, so its row needs a reconnect. attention={false} shows all connected. */
export const ATTENTION_ID = "slack";

export function withAttention(items: IntegrationItem[]): IntegrationItem[] {
  return items.map((item) =>
    item.id === ATTENTION_ID ? { ...item, status: "attention", description: "Alerts · #billing-ops · access ran out 2 Dec", meta: undefined } : item,
  );
}

/* Connected section */

export const CONNECTED = {
  title: "Connected",
  label: "Connected apps",
  summary: (count: number, needs: number) => `${count} ${count === 1 ? "app" : "apps"}${needs ? ` · ${needs} needs you` : ""}`,
  /** Paper sends a row to Settings › Integrations; this example opens its Configure panel in place. */
  hint: "Open an app to change what it syncs, in Settings › Integrations",
  connected: "Connected",
  attention: "Reconnect needed",
  reconnect: "Reconnect",
  empty: "Nothing connected yet",
  emptyHint: "Connect an app below and it shows here.",
} as const;

/* Add an app */

export const CATALOGUE = {
  title: "Add an app",
  note: (available: number, soon: number) => `${available} available${soon ? ` · ${soon} coming soon` : ""}`,
  /** Rows in the narrow list before Show n more. */
  narrowLimit: 3,
} as const;

/* Connect dialog */

export const CONNECT = {
  title: (name: string) => `Connect ${name}`,
  /** Under the title: category, who makes it, and how many teams use it. */
  description: (item: IntegrationItem) =>
    [item.category, `by ${item.publisher ?? item.name}`, item.meta?.replace(/^Used by/, "used by")].filter(Boolean).join(" · "),
  accountLabel: (item: IntegrationItem) => (item.category === "Payments" ? "Bill payments to" : "Use with"),
  permissionsLegend: (name: string) => `What ${name} can do`,
  required: "Required",
  handoff: (name: string) => `You’ll sign in on ${name} next`,
  cancel: "Cancel",
  continue: (name: string) => `Continue to ${name}`,
} as const;

export const CONNECT_ACCOUNTS: SelectOption[] = [
  { value: "us", label: "Northwind Inc. · USD" },
  { value: "uk", label: "Northwind UK Ltd · GBP" },
  { value: "de", label: "Northwind GmbH · EUR" },
];

export interface ConnectPermission {
  id: string;
  label: string;
  required: boolean;
}

/** What the app can do once connected: PayPal's own list, or a general one for the rest. */
export function permissionsFor(item: IntegrationItem): ConnectPermission[] {
  if (item.id === "paypal") {
    return [
      { id: "button", label: "Show a PayPal button on invoice pages", required: true },
      { id: "status", label: "Read payment status", required: true },
      { id: "refunds", label: "Refund PayPal payments from Northwind", required: false },
    ];
  }
  return [
    { id: "read", label: "Read invoices and customers", required: true },
    { id: "status", label: "Send status back to Northwind", required: true },
    { id: "write", label: `Change records in ${item.name}`, required: false },
  ];
}

/* Configure panel */

export const CONFIGURE = {
  description: (name: string) => `${name} · connected 12 Mar 2026`,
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
