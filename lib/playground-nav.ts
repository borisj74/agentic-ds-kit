import type { DocsNavGroup, DocsNavItem } from "agentic-ds-kit";
import {
  BellRing,
  Blocks,
  BookOpen,
  ChartColumn,
  Compass,
  Component,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  type LucideIcon,
  Monitor,
  Palette,
  Presentation,
  Sparkles,
  Table,
  TextCursorInput,
  Waves,
} from "lucide-react";
import { BLOCK_DOCS, blockDoc } from "./blocks";
import { SCREEN_DOCS, screenDoc } from "./screens";

export const COMPONENT_ITEMS = [
  "accordion",
  "agentinbox",
  "agentmonitor",
  "agentplan",
  "agentsteering",
  "agentcheckpoints",
  "agenttrail",
  "agenttree",
  "alert",
  "alertdialog",
  "anchornav",
  "appheader",
  "docsnav",
  "approvalcard",
  "assumptionlog",
  "autonomydial",
  "avatar",
  "avatargroup",
  "badge",
  "billingschedule",
  "blurcrossfade",
  "breadcrumb",
  "button",
  "buttongroup",
  "iconbutton",
  "splitbutton",
  "calendar",
  "card",
  "carousel",
  "cell",
  "changesummary",
  "chat",
  "chatcomposer",
  "checkbox",
  "citedanswer",
  "codesnippet",
  "collapsible",
  "colorpicker",
  "combobox",
  "command",
  "commentspanel",
  "commentthread",
  "contextmenu",
  "contextwindow",
  "runcost",
  "parallelattempts",
  "conveyor",
  "count",
  "delta",
  "currencyinput",
  "datagrid",
  "datatable",
  "datepicker",
  "daterangepicker",
  "datetimepicker",
  "decisioncard",
  "documentpreview",
  "donecheck",
  "divider",
  "drawer",
  "dropdownmenu",
  "empty",
  "loaderror",
  "experimentcard",
  "field",
  "fieldset",
  "filterbar",
  "filterbutton",
  "fileupload",
  "gradienttext",
  "gridbackground",
  "guardraillog",
  "headercell",
  "helppopover",
  "hovercard",
  "inlinediff",
  "input",
  "inputotp",
  "insightcard",
  "integrationpicker",
  "invoicedocument",
  "kbd",
  "link",
  "linklist",
  "listview",
  "loadinganimation",
  "memorypanel",
  "messageactions",
  "meter",
  "modal",
  "modalcard",
  "modelpicker",
  "multiselect",
  "navigationmenu",
  "notificationstack",
  "numberinput",
  "numbertransition",
  "pageheader",
  "pagination",
  "permissionrequest",
  "redactionpreview",
  "popover",
  "pricingplans",
  "progress",
  "progresssteps",
  "radiogroup",
  "resizable",
  "runlanes",
  "runningnow",
  "scheduledruns",
  "terminalstream",
  "knowledgesources",
  "toolconnections",
  "fileexplorer",
  "savebar",
  "scorecard",
  "scoreboard",
  "section",
  "segmentedcontrol",
  "select",
  "setupguide",
  "shimmertext",
  "slider",
  "spinner",
  "sidenav",
  "skeleton",
  "switch",
  "table",
  "tabs",
  "tag",
  "taginput",
  "taskboard",
  "taskbrief",
  "textarea",
  "timepicker",
  "tilegroup",
  "textreveal",
  "thinkinganimation",
  "tiltcard",
  "timeline",
  "toast",
  "toolcallcard",
  "tooltip",
  "tracewaterfall",
  "treeview",
  "usagelist",
  "usagemeter",
] as const;

/**
 * Deprecated components (status "deprecated" in contracts/index.json). They are left out of
 * COMPONENT_ITEMS and COMPONENT_GROUPS, so the nav, gallery, command palette and sitemap skip them;
 * their doc pages stay reachable for old links.
 */
export const DEPRECATED_COMPONENT_ITEMS = ["agentfleet", "agentlanes"] as const;

/** The PascalCase name the package exports. Use it for code (imports, prompts, contract text), not for display. */
export function componentCodeName(id: string): string {
  if (id === "agentfleet") return "AgentFleet";
  if (id === "agentplan") return "AgentPlan";
  if (id === "agenttrail") return "AgentTrail";
  if (id === "agentcheckpoints") return "AgentCheckpoints";
  if (id === "approvalcard") return "ApprovalCard";
  if (id === "assumptionlog") return "AssumptionLog";
  if (id === "agentmonitor") return "AgentMonitor";
  if (id === "permissionrequest") return "PermissionRequest";
  if (id === "redactionpreview") return "RedactionPreview";
  if (id === "runningnow") return "RunningNow";
  if (id === "scheduledruns") return "ScheduledRuns";
  if (id === "terminalstream") return "TerminalStream";
  if (id === "knowledgesources") return "KnowledgeSources";
  if (id === "toolconnections") return "ToolConnections";
  if (id === "fileexplorer") return "FileExplorer";
  if (id === "runlanes") return "RunLanes";
  if (id === "documentpreview") return "DocumentPreview";
  if (id === "toolcallcard") return "ToolCallCard";
  if (id === "agenttree") return "AgentTree";
  if (id === "agentlanes") return "AgentLanes";
  if (id === "agentinbox") return "AgentInbox";
  if (id === "decisioncard") return "DecisionCard";
  if (id === "donecheck") return "DoneCheck";
  if (id === "autonomydial") return "AutonomyDial";
  if (id === "agentsteering") return "AgentSteering";
  if (id === "modelpicker") return "ModelPicker";
  if (id === "chatcomposer") return "ChatComposer";
  if (id === "contextwindow") return "ContextWindow";
  if (id === "runcost") return "RunCost";
  if (id === "parallelattempts") return "ParallelAttempts";
  if (id === "citedanswer") return "CitedAnswer";
  if (id === "messageactions") return "MessageActions";
  if (id === "inlinediff") return "InlineDiff";
  if (id === "memorypanel") return "MemoryPanel";
  if (id === "tracewaterfall") return "TraceWaterfall";
  if (id === "usagemeter") return "UsageMeter";
  if (id === "changesummary") return "ChangeSummary";
  if (id === "experimentcard") return "ExperimentCard";
  if (id === "notificationstack") return "NotificationStack";
  if (id === "setupguide") return "SetupGuide";
  if (id === "commentthread") return "CommentThread";
  if (id === "commentspanel") return "CommentsPanel";
  if (id === "integrationpicker") return "IntegrationPicker";
  if (id === "pricingplans") return "PricingPlans";
  if (id === "invoicedocument") return "InvoiceDocument";
  if (id === "billingschedule") return "BillingSchedule";
  if (id === "taskboard") return "TaskBoard";
  if (id === "taskbrief") return "TaskBrief";
  if (id === "blurcrossfade") return "BlurCrossfade";
  if (id === "textreveal") return "TextReveal";
  if (id === "tiltcard") return "TiltCard";
  if (id === "gridbackground") return "GridBackground";
  if (id === "guardraillog") return "GuardrailLog";
  if (id === "gradienttext") return "GradientText";
  if (id === "anchornav") return "AnchorNav";
  if (id === "docsnav") return "DocsNav";
  if (id === "appheader") return "AppHeader";
  if (id === "pageheader") return "PageHeader";
  if (id === "radiogroup") return "RadioGroup";
  if (id === "buttongroup") return "ButtonGroup";
  if (id === "iconbutton") return "IconButton";
  if (id === "splitbutton") return "SplitButton";
  if (id === "alertdialog") return "AlertDialog";
  if (id === "avatar") return "Avatar";
  if (id === "avatargroup") return "AvatarGroup";
  if (id === "barchart") return "BarChart";
  if (id === "barlist") return "BarList";
  if (id === "combochart") return "ComboChart";
  if (id === "scatterchart") return "ScatterChart";
  if (id === "heatmap") return "Heatmap";
  if (id === "datagrid") return "DataGrid";
  if (id === "datatable") return "DataTable";
  if (id === "headercell") return "HeaderCell";
  if (id === "helppopover") return "HelpPopover";
  if (id === "hovercard") return "HoverCard";
  if (id === "combobox") return "Combobox";
  if (id === "contextmenu") return "ContextMenu";
  if (id === "currencyinput") return "CurrencyInput";
  if (id === "datetimepicker") return "DateTimePicker";
  if (id === "datepicker") return "DatePicker";
  if (id === "daterangepicker") return "DateRangePicker";
  if (id === "insightcard") return "InsightCard";
  if (id === "kbd") return "Kbd";
  if (id === "segmentedcontrol") return "SegmentedControl";
  if (id === "tilegroup") return "TileGroup";
  if (id === "linechart") return "LineChart";
  if (id === "listview") return "ListView";
  if (id === "modalcard") return "ModalCard";
  if (id === "multiselect") return "MultiSelect";
  if (id === "navigationmenu") return "NavigationMenu";
  if (id === "piechart") return "PieChart";
  if (id === "progresssteps") return "ProgressSteps";
  if (id === "loaderror") return "LoadError";
  if (id === "scorecard") return "Scorecard";
  if (id === "scoreboard") return "Scoreboard";
  if (id === "sidenav") return "SideNav";
  if (id === "inputotp") return "InputOTP";
  if (id === "dropdownmenu") return "DropdownMenu";
  if (id === "fieldset") return "FieldSet";
  if (id === "savebar") return "SaveBar";
  if (id === "filterbutton") return "FilterButton";
  if (id === "fileupload") return "FileUpload";
  if (id === "filterbar") return "FilterBar";
  if (id === "codesnippet") return "CodeSnippet";
  if (id === "colorpicker") return "ColorPicker";
  if (id === "linklist") return "LinkList";
  if (id === "loadinganimation") return "LoadingAnimation";
  if (id === "numberinput") return "NumberInput";
  if (id === "numbertransition") return "NumberTransition";
  if (id === "shimmertext") return "ShimmerText";
  if (id === "thinkinganimation") return "ThinkingAnimation";
  if (id === "timeline") return "Timeline";
  if (id === "toast") return "Toast";
  if (id === "treeview") return "TreeView";
  if (id === "usagelist") return "UsageList";
  if (id === "taginput") return "TagInput";
  if (id === "timepicker") return "TimePicker";
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/**
 * The name people read in the docs: the code name split into words ("TreeView" -> "Tree View",
 * "InputOTP" -> "Input OTP", "BarChart" -> "Bar Chart"). Docs-only; code keeps componentCodeName.
 */
export function componentLabel(id: string): string {
  return componentCodeName(id)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
}

/** Docs sidebar groups. Charts are their own group, not a nest under Cell. */
export const COMPONENT_GROUPS = [
  {
    label: "AI",
    ids: ["agentcheckpoints", "agentinbox", "agentmonitor", "agentplan", "agentsteering", "agenttrail", "agenttree", "approvalcard", "assumptionlog", "autonomydial", "chat", "chatcomposer", "citedanswer", "contextwindow", "decisioncard", "documentpreview", "donecheck", "fileexplorer", "guardraillog", "inlinediff", "insightcard", "knowledgesources", "loadinganimation", "memorypanel", "messageactions", "modelpicker", "numbertransition", "parallelattempts", "permissionrequest", "redactionpreview", "runcost", "runlanes", "runningnow", "scheduledruns", "shimmertext", "taskbrief", "terminalstream", "thinkinganimation", "toolcallcard", "toolconnections", "tracewaterfall", "usagemeter"],
  },
  {
    label: "SaaS",
    ids: ["billingschedule", "changesummary", "commentspanel", "commentthread", "experimentcard", "integrationpicker", "invoicedocument", "notificationstack", "pricingplans", "setupguide", "taskboard"],
  },
  {
    label: "Motion",
    ids: ["blurcrossfade", "gradienttext", "gridbackground", "textreveal", "tiltcard"],
  },
  {
    label: "Forms",
    ids: [
      "button",
      "buttongroup",
      "iconbutton",
      "splitbutton",
      "checkbox",
      "colorpicker",
      "combobox",
      "currencyinput",
      "datepicker",
      "daterangepicker",
      "datetimepicker",
      "field",
      "fieldset",
      "fileupload",
      "filterbar",
      "filterbutton",
      "input",
      "inputotp",
      "multiselect",
      "numberinput",
      "radiogroup",
      "savebar",
      "select",
      "segmentedcontrol",
      "taginput",
      "slider",
      "switch",
      "textarea",
      "tilegroup",
      "timepicker",
    ],
  },
  {
    label: "Data display",
    ids: [
      "accordion",
      "avatar",
      "avatargroup",
      "calendar",
      "card",
      "carousel",
      "cell",
      "codesnippet",
      "collapsible",
      "conveyor",
      "datagrid",
      "datatable",
      "divider",
      "headercell",
      "listview",
      "meter",
      "scorecard",
      "scoreboard",
      "section",
      "resizable",
      "table",
      "timeline",
      "treeview",
      "usagelist",
    ],
  },
  {
    label: "Overlays",
    ids: ["alertdialog", "command", "contextmenu", "drawer", "dropdownmenu", "helppopover", "hovercard", "modal", "modalcard", "popover"],
  },
  {
    label: "Navigation",
    ids: [
      "anchornav",
      "appheader",
      "docsnav",
      "breadcrumb",
      "link",
      "linklist",
      "navigationmenu",
      "pageheader",
      "pagination",
      "sidenav",
      "tabs",
    ],
  },
  {
    label: "Feedback",
    ids: [
      "alert",
      "badge",
      "count",
      "delta",
      "kbd",
      "empty",
      "loaderror",
      "progress",
      "progresssteps",
      "skeleton",
      "spinner",
      "tag",
      "toast",
      "tooltip",
    ],
  },
  {
    label: "Charts",
    ids: ["barchart", "barlist", "combochart", "heatmap", "linechart", "piechart", "scatterchart"],
  },
] as const;

export const FOUNDATION_ITEMS = [
  { slug: "color", label: "Color" },
  { slug: "typography", label: "Typography" },
  { slug: "spacing", label: "Spacing" },
  { slug: "icons", label: "Icons" },
  { slug: "grid", label: "Grid systems" },
  { slug: "radius", label: "Radius" },
  { slug: "border", label: "Border" },
  { slug: "shadow", label: "Shadow" },
  { slug: "motion", label: "Motion" },
  { slug: "opacity", label: "Opacity" },
] as const;

export const PATTERN_ITEMS = [
  { slug: "dashboard", label: "Dashboard" },
  { slug: "settings-form", label: "Settings form" },
  { slug: "list-detail", label: "List detail" },
  { slug: "empty-first-run", label: "Empty first run" },
  { slug: "sign-in", label: "Sign in" },
  { slug: "app-shell", label: "App shell" },
  { slug: "billing-schedule", label: "Billing schedule" },
  { slug: "integrations", label: "Integrations" },
  { slug: "integration-settings", label: "Integration settings" },
  { slug: "settings", label: "Settings" },
  { slug: "team-members", label: "Team members" },
  { slug: "account-security", label: "Account security" },
  { slug: "notification-settings", label: "Notification settings" },
  { slug: "onboarding", label: "Onboarding" },
  { slug: "insight-stack", label: "Insight stack" },
  { slug: "run-detail", label: "Run detail" },
  { slug: "assistant-start", label: "Assistant start" },
  { slug: "agent-activity", label: "Agent activity" },
  { slug: "agent-permissions", label: "Agent permissions" },
  { slug: "layouts", label: "Layouts" },
] as const;

export type PatternSlug = (typeof PATTERN_ITEMS)[number]["slug"];

/** Blocks: larger kit components for a whole area of a screen (contracts with "kind": "block"). A–Z. */
export const BLOCK_ITEMS = BLOCK_DOCS.map(({ slug, label, contract }) => ({ slug, label, id: contract.id, category: contract.category }));

export type BlockSlug = string;

/** Screens: whole pages exported from the kit (contracts/screens/, "group": "screen"). A–Z. */
export const SCREEN_ITEMS = SCREEN_DOCS.map(({ slug, label, contract }) => ({ slug, label, id: contract.id, category: contract.category }));

export function isScreenPageSlug(value: string): boolean {
  return screenDoc(value) !== undefined;
}

export function isBlockSlug(value: string): value is BlockSlug {
  return blockDoc(value) !== undefined;
}

const PATTERN_HASH_ALIASES: Record<string, PatternSlug> = {
  research: "empty-first-run",
  projects: "list-detail",
  "launch-brief": "list-detail",
  "qa-checklist": "list-detail",
  "release-notes": "list-detail",
  "support-macros": "list-detail",
  activity: "dashboard",
  inbox: "dashboard",
  invite: "dashboard",
  delivery: "dashboard",
  insights: "dashboard",
};

export function isPatternSlug(value: string): value is PatternSlug {
  return PATTERN_ITEMS.some((item) => item.slug === value);
}

/** Old `/patterns#…` links land on the matching route. Unknown hashes open Dashboard. */
export function patternSlugFromHash(hash: string): PatternSlug {
  const key = hash.replace(/^#/, "").toLowerCase();
  if (isPatternSlug(key)) return key;
  return PATTERN_HASH_ALIASES[key] ?? "dashboard";
}

export interface ComponentNavLink {
  id: string;
  href: string;
  label: string;
}

export interface PlaygroundCommandLink {
  id: string;
  label: string;
  href: string;
}

export interface PlaygroundCommandSection {
  heading: "Foundations" | "Components" | "Blocks" | "Screens" | "Patterns";
  items: PlaygroundCommandLink[];
}

/** Pages the command palette can open: foundations, every component, block, screen and pattern. */
export function playgroundCommandSections(): PlaygroundCommandSection[] {
  return [
    {
      heading: "Foundations",
      items: FOUNDATION_ITEMS.map((item) => ({
        id: `foundation:${item.slug}`,
        label: item.label,
        href: `/foundations#${item.slug}`,
      })),
    },
    {
      heading: "Components",
      items: componentNavLinks().map((link) => ({
        id: `component:${link.id}`,
        label: link.label,
        href: link.href,
      })),
    },
    {
      heading: "Blocks",
      items: BLOCK_ITEMS.map((item) => ({
        id: `block:${item.slug}`,
        label: item.label,
        href: `/blocks/${item.slug}`,
      })),
    },
    {
      heading: "Screens",
      items: SCREEN_ITEMS.map((item) => ({
        id: `screen:${item.slug}`,
        label: item.label,
        href: `/screens/${item.slug}`,
      })),
    },
    {
      heading: "Patterns",
      items: PATTERN_ITEMS.map((item) => ({
        id: `pattern:${item.slug}`,
        label: item.label,
        href: `/patterns/${item.slug}`,
      })),
    },
  ];
}

/**
 * Every component in the nav's order (also prev / next on component pages): COMPONENT_GROUPS in
 * registry order, then A–Z inside each group.
 */
export function componentNavLinks(): ComponentNavLink[] {
  return COMPONENT_GROUPS.flatMap((group) =>
    byLabel(
      group.ids.map((id) => ({
        id,
        href: `/components/${id}`,
        label: componentLabel(id),
      })),
    ),
  );
}

export function componentNeighbors(id: string): {
  prev: ComponentNavLink | null;
  next: ComponentNavLink | null;
} {
  const links = componentNavLinks();
  const index = links.findIndex((link) => link.id === id);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? links[index - 1] : null,
    next: index < links.length - 1 ? links[index + 1] : null,
  };
}

/** A–Z by label, ignoring case: the order of every catalog list in the site nav. */
function byLabel<T extends { label: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
}

function componentLeaves(ids: readonly string[], pathname: string): DocsNavItem[] {
  return byLabel(
    ids.map((id) => ({
      href: `/components/${id}`,
      label: componentLabel(id),
      active: pathname === `/components/${id}`,
    })),
  );
}

/**
 * Foundation sections in reading order, for the site nav under Design system, then Studio. They are
 * hash sections of /foundations; `hash` is null until the client has read it, so none is active then.
 */
function foundationLeaves(pathname: string, hash: string | null): DocsNavItem[] {
  const current = pathname === "/foundations" && hash !== null ? hash.toLowerCase() || "color" : null;
  return [
    ...FOUNDATION_ITEMS.map((item) => ({
      href: `/foundations#${item.slug}`,
      label: item.label,
      active: current === item.slug,
    })),
    { href: "/studio", label: "Studio", active: pathname === "/studio" },
  ];
}

/** Pattern pages A–Z, for the site nav under Patterns. */
function patternLeaves(pathname: string): DocsNavItem[] {
  return byLabel(
    PATTERN_ITEMS.map((item) => ({
      href: `/patterns/${item.slug}`,
      label: item.label,
      active: pathname === `/patterns/${item.slug}`,
    })),
  );
}

/** Showcase pages: whole product flows built from kit pieces (docs pages, not kit screens). */
const SHOWCASE_PAGES = [{ href: "/showcase/ship-the-billing-fix", label: "Ship the billing fix" }] as const;

/** Docs pages in reading order, for the Docs group. */
const DOC_PAGES = [
  { href: "/", label: "Home" },
  { href: "/start-here", label: "Start here" },
  { href: "/get-started", label: "Get started" },
  { href: "/mcp", label: "MCP server" },
  { href: "/theming", label: "Theming" },
  { href: "/theme", label: "Theme builder" },
  { href: "/contract-fit", label: "Contract fit" },
] as const;

/** Decorative icon per site nav group (DocsNav renders it aria-hidden, left of the label). */
const SITE_NAV_GROUP_ICONS: Record<(typeof SITE_NAV_GROUP_LABELS)[number], LucideIcon> = {
  Docs: BookOpen,
  "Design system": Palette,
  Components: Component,
  Blocks: Blocks,
  Screens: Monitor,
  Patterns: LayoutTemplate,
  Showcase: Presentation,
};

/** Decorative icon per component subgroup, keyed by COMPONENT_GROUPS label. */
export const COMPONENT_GROUP_ICONS: Record<(typeof COMPONENT_GROUPS)[number]["label"], LucideIcon> = {
  AI: Sparkles,
  SaaS: LayoutDashboard,
  Motion: Waves,
  Forms: TextCursorInput,
  "Data display": Table,
  Overlays: Layers,
  Navigation: Compass,
  Feedback: BellRing,
  Charts: ChartColumn,
};

/**
 * The site nav as seven DocsNav groups: Docs, Design system, Components, Blocks, Screens, Patterns
 * and Showcase. Each opens and closes on its own (the shell passes openGroups; all start open).
 * Docs and Design system keep their reading order. Components is Overview, then one subgroup per
 * COMPONENT_GROUPS entry (registry order, A–Z inside, count from the registry); Blocks, Screens and
 * Patterns put Overview first, then A–Z. Every group and component subgroup has a decorative icon.
 */
export function buildSiteNavGroups(pathname: string, hash: string | null = null): DocsNavGroup[] {
  const docs: DocsNavItem[] = DOC_PAGES.map((page) => ({
    href: page.href,
    label: page.label,
    active: pathname === page.href,
  }));
  const components: DocsNavItem[] = [
    { href: "/components", label: "Overview", active: pathname === "/components" },
    ...COMPONENT_GROUPS.map((group) => ({
      href: `/components?group=${encodeURIComponent(group.label)}`,
      label: group.label,
      icon: COMPONENT_GROUP_ICONS[group.label],
      count: group.ids.length,
      items: componentLeaves(group.ids, pathname),
    })),
  ];
  const patterns: DocsNavItem[] = [
    { href: "/patterns", label: "Overview", active: pathname === "/patterns" },
    ...patternLeaves(pathname),
  ];
  const blocks: DocsNavItem[] = [
    { href: "/blocks", label: "Overview", active: pathname === "/blocks" },
    ...byLabel(
      BLOCK_ITEMS.map((item) => ({
        href: `/blocks/${item.slug}`,
        label: item.label,
        active: pathname === `/blocks/${item.slug}`,
      })),
    ),
  ];
  const screens: DocsNavItem[] = [
    { href: "/screens", label: "Overview", active: pathname === "/screens" },
    ...byLabel(
      SCREEN_ITEMS.map((item) => ({
        href: `/screens/${item.slug}`,
        label: item.label,
        active: pathname === `/screens/${item.slug}`,
      })),
    ),
  ];
  const showcase: DocsNavItem[] = SHOWCASE_PAGES.map((page) => ({
    href: page.href,
    label: page.label,
    active: pathname === page.href,
  }));
  return [
    { label: "Docs", icon: SITE_NAV_GROUP_ICONS.Docs, items: docs },
    { label: "Design system", icon: SITE_NAV_GROUP_ICONS["Design system"], items: foundationLeaves(pathname, hash) },
    { label: "Components", icon: SITE_NAV_GROUP_ICONS.Components, items: components },
    { label: "Blocks", icon: SITE_NAV_GROUP_ICONS.Blocks, items: blocks },
    { label: "Screens", icon: SITE_NAV_GROUP_ICONS.Screens, items: screens },
    { label: "Patterns", icon: SITE_NAV_GROUP_ICONS.Patterns, items: patterns },
    { label: "Showcase", icon: SITE_NAV_GROUP_ICONS.Showcase, items: showcase },
  ];
}

function itemMatches(item: DocsNavItem, query: string): boolean {
  const href = item.href.toLowerCase();
  const label = item.label.toLowerCase();
  return label.includes(query) || href.includes(query);
}

/** Keep groups that match the query, and the leaves inside them that match. */
export function filterPlaygroundNavGroups(groups: DocsNavGroup[], query: string): DocsNavGroup[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return groups;

  return groups.flatMap((group) => {
    if (group.label.toLowerCase().includes(normalized)) return [group];
    const items = group.items.flatMap((item) => {
      if (item.items && item.items.length > 0) {
        if (itemMatches(item, normalized)) return [item];
        const children = item.items.filter((child) => itemMatches(child, normalized));
        return children.length > 0 ? [{ ...item, items: children }] : [];
      }
      return itemMatches(item, normalized) ? [item] : [];
    });
    return items.length > 0 ? [{ ...group, items }] : [];
  });
}

/** Search results skip the accordion so every match is visible. */
export function flattenPlaygroundNav(groups: DocsNavGroup[]): DocsNavItem[] {
  return groups.flatMap((group) =>
    group.items.flatMap((item) => (item.items && item.items.length > 0 ? item.items : [item])),
  );
}

export const PLAYGROUND_DOCSNAV_DEMO_GROUPS: DocsNavGroup[] = [
  {
    label: "Getting started",
    items: [
      { href: "/get-started", label: "Get started", active: false },
      { href: "/theming", label: "Theming", active: false },
    ],
  },
  {
    label: "Patterns",
    items: [
      { href: "/patterns/dashboard", label: "Dashboard", active: true },
      { href: "/patterns/settings", label: "Settings", active: false },
    ],
  },
];

/** The site nav's group labels, in order: every one starts open. */
export const SITE_NAV_GROUP_LABELS = ["Docs", "Design system", "Components", "Blocks", "Screens", "Patterns", "Showcase"] as const;

/** sessionStorage key for the open docs nav groups (see app/_components/useNavOpenGroups). */
export const NAV_OPEN_STORAGE_KEY = "nistha-docs-nav-open";

/** id of the style tag NAV_OPEN_INIT_SCRIPT adds; useNavOpenGroups removes it once React has the stored state. */
export const NAV_OPEN_STYLE_ID = "nistha-docs-nav-closed";

/**
 * Runs in <head> before first paint. The server renders every group open, so on a reload the
 * groups closed in this session would paint open for a frame and then snap shut. This collapses
 * them first, matching DocsNav's group panel ids (`nav-group-<label, spaces to dashes, lower case>`)
 * and their toggles. The style is removed as soon as React renders the same open set.
 */
export const NAV_OPEN_INIT_SCRIPT = `(function(){try{var raw=sessionStorage.getItem(${JSON.stringify(NAV_OPEN_STORAGE_KEY)});if(raw===null)return;var open=JSON.parse(raw);if(!Array.isArray(open))return;var labels=${JSON.stringify(SITE_NAV_GROUP_LABELS)};var css="";labels.forEach(function(label){if(open.indexOf(label)!==-1)return;var id="nav-group-"+label.replace(/\\s+/g,"-").toLowerCase();css+="#"+id+"{grid-template-rows:0fr!important}[aria-controls=\\""+id+"\\"] svg{transform:none!important}";});if(!css)return;var style=document.createElement("style");style.id=${JSON.stringify(NAV_OPEN_STYLE_ID)};style.textContent=css;document.head.appendChild(style);}catch(e){}})();`;
