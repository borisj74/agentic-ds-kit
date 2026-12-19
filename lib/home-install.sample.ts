/**
 * The install section's patterns: the four the home page shows, with the files
 * `npx agentic-ds-kit add <id>` writes (from packages/kit/patterns-src/index.json), each file's
 * line count and its first 20 lines, copied as written from packages/kit/patterns-src/<id>/.
 * Snapshot data: update it when one of these patterns' files changes.
 */

export interface InstallFile {
  name: string;
  /** Lines in the file. */
  lines: number;
  /** The file's first lines, as written. */
  head: string;
}

export interface InstallPattern {
  id: string;
  label: string;
  /** The pattern's main component file, open first. */
  main: string;
  /** The /frame/patterns/<id> view the live pane shows, and its label. */
  view: string;
  state: string;
  caption: string;
  files: InstallFile[];
  /** Patterns it builds on, copied beside it. */
  requires: { id: string; files: InstallFile[] }[];
}

export const INSTALL_PATTERNS: InstallPattern[] = [
  {
    "id": "run-detail",
    "label": "Run detail",
    "main": "RunDetailPattern.tsx",
    "view": "failed",
    "state": "Failed state",
    "caption": "Run it in your app folder, then open the page to see the run.",
    "files": [
      {
        "name": "RunDetailPattern.tsx",
        "lines": 144,
        "head": "\"use client\";\n\nimport { useEffect, useSyncExternalStore, type ReactNode } from \"react\";\nimport { ArrowLeft } from \"lucide-react\";\nimport { AppHeader, Avatar, Button, PageHeader, RunDetail } from \"agentic-ds-kit\";\nimport { RUN_PAGE, RUNS, type RunDetailState } from \"./run-detail-data\";\nimport \"./RunDetailPattern.css\";\n\nexport interface RunDetailPatternProps {\n  /** Which demo run to show. Default \"failed\". */\n  state?: RunDetailState;\n  /** The Runs list: the breadcrumb, and the back button below 640. Default \"#\". */\n  runsHref?: string;\n  onAsk?: () => void;\n  onRetry?: (stepId: string) => void;\n  onPause?: () => void;\n  onStop?: () => void;\n  /** Fill the viewport height (layout-shell--viewport). Default true; turn it off inside a framed preview. */\n  viewport?: boolean;\n  /**"
      },
      {
        "name": "RunDetailPattern.css",
        "lines": 31,
        "head": "/* Plain CSS, not a CSS Module: a turbopack \"*.css\" rule (stock in create-next-app) turns modules into\n   global CSS with no class map. The run-detail-pattern__ prefix keeps names unique. */\n\n\n/* Below 640: the back bar holds Runs and Ask on the card surface, over a rule. */\n.run-detail-pattern__topbar {\n  flex-wrap: nowrap;\n  padding-inline: var(--space-4);\n  padding-block: var(--space-2);\n  border-bottom: var(--border-width-thin) solid var(--line-default);\n  background: var(--surface-card);\n}\n\n/* The note under the calls lines up with the calls column, 8 under the last card. It goes with the\n   split: once the trail and calls stack (38rem, as layout.css), it hides, as on the 390 board. */\n.run-detail-pattern__note-row {\n  margin-top: calc(var(--space-2) * -1);\n}\n\n.run-detail-pattern__note {"
      },
      {
        "name": "index.ts",
        "lines": 3,
        "head": "export { RunDetailPattern } from \"./RunDetailPattern\";\nexport type { RunDetailPatternProps } from \"./RunDetailPattern\";\nexport type { RunDetailState } from \"./run-detail-data\";"
      },
      {
        "name": "run-detail-data.ts",
        "lines": 122,
        "head": "import { type RunDetailRun, type RunDetailStep, type TraceSpan } from \"agentic-ds-kit\";\n\n/** Demo data: Northwind's invoice reconciler on INV-1842. Replace it with your run. */\n\nexport type RunDetailState = \"failed\" | \"running\" | \"done\";\n\nexport const RUN_PAGE = {\n  product: \"Northwind\",\n  account: { name: \"Boris Jov\", initials: \"BJ\" },\n  runs: \"Runs\",\n  id: \"INV-1842\",\n  title: \"Reconcile INV-1842\",\n  meta: \"Halvorsen Freight · $4,180.00 due 15 Nov · started 09:12 today\",\n  metaShort: \"Halvorsen Freight · $4,180.00 due 15 Nov · started 09:12\",\n};\n\nconst FETCH: RunDetailStep = {\n  id: \"fetch\",\n  agentId: \"reconciler\",\n  label: \"Fetch Stripe charges\","
      },
      {
        "name": "run-detail.contract.json",
        "lines": 46,
        "head": "{\n  \"id\": \"run-detail\",\n  \"status\": \"deprecated\",\n  \"level\": \"template\",\n  \"role\": \"example\",\n  \"roleNote\": \"An example of what you can build from kit components. Start from it, change it, or ignore it; layout is your choice. Follow `must` (kit look and accessibility); `defaults` are this example's suggestions, change any of them.\",\n  \"delivery\": \"copy-in\",\n  \"add\": \"npx agentic-ds-kit add run-detail\",\n  \"import\": \"import { RunDetailPattern } from \\\"@/components/patterns/run-detail\\\";\",\n  \"copyNote\": \"Not exported from agentic-ds-kit. add copies the source into your app (components/patterns/run-detail/) with this contract beside it. You own the copy: replace the demo data, rearrange or drop sections, and keep the `must` lines.\",\n  \"intent\": \"Deprecated: use the RunDetail block, which will replace the run-detail pattern in the next minor release. One agent run as a page: AppHeader, a PageHeader with a Runs breadcrumb, the run's meta line and Ask, then the kit RunDetail block with calls=\\\"all\\\" and the run trace. The monitor is a one-row bar (status, agent, headline, elapsed, cost; Pause and Stop run while running), the step trail and compact trace sit beside every started step's ToolCallCard, the failed one open with its error, attempt and Retry. Below 640 a back bar (Runs, Ask) replaces AppHeader and the page is one column.\",\n  \"contains\": [\n    \"appheader\",\n    \"avatar\",\n    \"pageheader\",\n    \"button\",\n    \"rundetail\"\n  ],\n  \"props\": {\n    \"topBar\": {"
      }
    ],
    "requires": []
  },
  {
    "id": "agent-permissions",
    "label": "Agent permissions",
    "main": "AgentPermissionsPattern.tsx",
    "view": "default",
    "state": "Waiting on a request",
    "caption": "Run it in your app folder, then open the page to set what each agent may do.",
    "files": [
      {
        "name": "AgentPermissionsPattern.tsx",
        "lines": 427,
        "head": "\"use client\";\n\nimport { useId, useState, useSyncExternalStore, type ReactNode } from \"react\";\nimport { Hand, Lock, Play, type LucideIcon } from \"lucide-react\";\nimport {\n  AppHeader,\n  AutonomyDial,\n  Avatar,\n  Button,\n  Card,\n  CurrencyInput,\n  Drawer,\n  Field,\n  IconButton,\n  ListView,\n  PageHeader,\n  PermissionRequest,\n  RadioGroup,\n  SideNav,\n  Switch,"
      },
      {
        "name": "AgentPermissionsPattern.css",
        "lines": 115,
        "head": "/* Plain CSS, not a CSS Module: a turbopack \"*.css\" rule (stock in create-next-app) turns modules into\n   global CSS with no class map. The agent-permissions-pattern__ prefix keeps names unique. */\n\n/* The centred column (layout-container-md): header, request and table, at layout-content's own gap. */\n.agent-permissions-pattern__column {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  align-content: start;\n  gap: var(--space-gap-lg);\n  min-width: 0;\n}\n\n.agent-permissions-pattern__table-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: var(--space-3);\n  padding: var(--space-4);\n  /* The same divider Card draws under its own header. */\n  border-bottom: var(--border-divider) solid var(--border-faint);"
      },
      {
        "name": "agent-permissions-data.ts",
        "lines": 200,
        "head": "import { type AutonomyStop, type PermissionScope, type SideNavGroup } from \"agentic-ds-kit\";\n\n/** Demo data: Northwind's billing agents. Replace it with your agents and actions. */\n\n/** Where the pending request stands. pending and error keep the card; granted and denied are one line. */\nexport type AgentPermissionsRequestState = \"pending\" | \"error\" | \"granted\" | \"denied\";\n\n/** run: on its own · limit: up to an amount · ask: asks first · never: never on its own (policy). */\nexport type AgentActionLevel = \"run\" | \"limit\" | \"ask\" | \"never\";\n\nexport interface AgentAction {\n  id: string;\n  /** What the agent does, e.g. \"Issue refunds\". */\n  name: string;\n  agent: string;\n  /** When or how it acts, e.g. \"7 days after due\". */\n  condition: string;\n  level: AgentActionLevel;\n  /** USD, for level \"limit\". */\n  limit?: number;"
      },
      {
        "name": "agent-permissions.contract.json",
        "lines": 55,
        "head": "{\n  \"id\": \"agent-permissions\",\n  \"status\": \"stable\",\n  \"level\": \"template\",\n  \"role\": \"example\",\n  \"roleNote\": \"An example of what you can build from kit components. Start from it, change it, or ignore it; layout is your choice. Follow `must` (kit look and accessibility); `defaults` are this example's suggestions, change any of them.\",\n  \"delivery\": \"copy-in\",\n  \"add\": \"npx agentic-ds-kit add agent-permissions\",\n  \"import\": \"import { AgentPermissionsPattern } from \\\"@/components/patterns/agent-permissions\\\";\",\n  \"copyNote\": \"Not exported from agentic-ds-kit. add copies the source into your app (components/patterns/agent-permissions/) with this contract beside it. You own the copy: replace the demo data, rearrange or drop sections, and keep the `must` lines.\",\n  \"intent\": \"What each agent may do on its own, as a page: AppHeader, a PageHeader with a count of waiting requests and Ask, the pending kit PermissionRequest first (Grant / Deny, then one line), a Table of actions with each level as an icon plus a word and a ghost Edit, a Card with a Switch that makes every action ask first, and an AutonomyDial for the default level of new actions. Edit opens a kit Drawer with a card RadioGroup and, for an amount, a CurrencyInput under the group. Below 640 the nav opens in a Drawer from a Menu button, the Table becomes a drill ListView, Edit opens from the bottom and the dial is left out.\",\n  \"contains\": [\n    \"appheader\",\n    \"avatar\",\n    \"iconbutton\",\n    \"drawer\",\n    \"sidenav\",\n    \"pageheader\",\n    \"button\",\n    \"permissionrequest\","
      },
      {
        "name": "index.ts",
        "lines": 3,
        "head": "export { AgentPermissionsPattern } from \"./AgentPermissionsPattern\";\nexport type { AgentPermissionsPatternProps } from \"./AgentPermissionsPattern\";\nexport type { AgentAction, AgentActionLevel, AgentPermissionsRequestState } from \"./agent-permissions-data\";"
      }
    ],
    "requires": []
  },
  {
    "id": "dashboard",
    "label": "Dashboard",
    "main": "DashboardPattern.tsx",
    "view": "overview",
    "state": "Overview",
    "caption": "It copies app-shell/ beside it too, the frame the dashboard sits in.",
    "files": [
      {
        "name": "DashboardPattern.tsx",
        "lines": 842,
        "head": "\"use client\";\n\nimport { useEffect, useRef, useState, type ReactNode } from \"react\";\nimport {\n  Badge,\n  BarList,\n  Button,\n  Card,\n  Chat,\n  ComboChart,\n  DateRangePicker,\n  Empty,\n  Field,\n  Heatmap,\n  InsightCard,\n  LineChart,\n  ListView,\n  PageHeader,\n  Scoreboard,\n  SegmentedControl,"
      },
      {
        "name": "DashboardPattern.css",
        "lines": 81,
        "head": "/* Plain CSS, not a CSS Module (see AppShellPattern.css). The dashboard-pattern__ prefix keeps names\n   unique. Layout comes from the kit layout classes; this file only stacks and lines up. */\n\n/* Every number on the page uses tabular figures, so columns of values line up. */\n.dashboard-pattern {\n  font-variant-numeric: tabular-nums;\n}\n\n/* Each tab's column of cards, in source order (the visual order at every width). */\n.dashboard-pattern__body {\n  display: grid;\n  gap: var(--space-gap-lg);\n  padding-block-start: var(--space-stack-md);\n  min-width: 0;\n}\n\n/* The chart finding's figure, in the tone of the change: good news success, bad news danger. */\n.dashboard-pattern__good {\n  color: var(--text-success);\n}"
      },
      {
        "name": "dashboard-data.ts",
        "lines": 473,
        "head": "/**\n * Demo data for DashboardPattern: a made-up subscription business (Northwind's billing home).\n * Replace it with your own. Every number on the screen comes from here, so the KPIs, the chart\n * titles, Needs attention, the overdue invoices and the sample chat answer always agree.\n */\nimport { type BadgeTone, type ChatMessage, type LineChartAnnotation, type ListViewItem } from \"agentic-ds-kit\";\n\nexport type DashboardPeriod = \"30d\" | \"3m\" | \"12m\";\nexport type DashboardGranularity = \"daily\" | \"weekly\" | \"monthly\";\nexport type DashboardMetricId = \"mrr\" | \"collected\" | \"overdue\" | \"failed\";\n\nexport const PERIODS: { value: DashboardPeriod; label: string; short: string }[] = [\n  { value: \"30d\", label: \"Last 30 days\", short: \"last 30 days\" },\n  { value: \"3m\", label: \"Last 3 months\", short: \"last 3 months\" },\n  { value: \"12m\", label: \"Last 12 months\", short: \"last 12 months\" },\n];\n\nexport const GRANULARITIES: { value: DashboardGranularity; label: string }[] = [\n  { value: \"daily\", label: \"Daily\" },\n  { value: \"weekly\", label: \"Weekly\" },"
      },
      {
        "name": "dashboard.contract.json",
        "lines": 153,
        "head": "{\n  \"id\": \"dashboard\",\n  \"status\": \"stable\",\n  \"level\": \"template\",\n  \"role\": \"example\",\n  \"roleNote\": \"An example of what you can build from kit components. Start from it, change it, or ignore it; layout is your choice. Follow `must` (kit look and accessibility); `defaults` are this example's suggestions, change any of them.\",\n  \"delivery\": \"copy-in\",\n  \"add\": \"npx agentic-ds-kit add dashboard\",\n  \"requires\": [\"app-shell\"],\n  \"import\": \"import { DashboardPattern } from \\\"@/components/patterns/dashboard\\\";\",\n  \"copyNote\": \"Not exported from agentic-ds-kit. add copies the source into your app (components/patterns/dashboard/) with this contract beside it, and the app-shell example it renders into components/patterns/app-shell/ (kept if you already have it). You own the copies: replace the demo data in dashboard-data.ts, pass your nav through shell, drop the cards you don't need, and keep the `must` lines.\",\n  \"intent\": \"A billing home for a subscription business inside the app-shell example (inset): a title with Export and one solid New invoice, and two Tabs. Overview: four selectable KPIs (MRR, Collected, Overdue, Failed payments) that pick the revenue chart's metric, the revenue LineChart with a labelled reference line and a title that states the finding, a Needs attention rail, and the oldest overdue invoices. Revenue: the period / granularity / compare controls, a dismissible one-sentence summary, MRR movements, revenue by plan, retention by signup month and top plans. Every Overview card has a labelled Ask in its footer that opens the work panel's Ask tab (kit Chat with a context chip); the panel's other tab is What changed.\",\n  \"useWhen\": [\n    \"A home page where a few headline numbers each open a closer look in one main chart, next to the work that needs a person today\",\n    \"Billing, recurring revenue or any metric set with this period against the last\",\n    \"A dashboard where people should be able to ask about one card without leaving the page\"\n  ],\n  \"doNotUseWhen\": [\n    \"One list of records to work through — start from list-detail\",\n    \"A page with one number or one chart — compose LineChart or Scoreboard directly\","
      },
      {
        "name": "index.ts",
        "lines": 10,
        "head": "export { DashboardPattern, DASHBOARD_DEMO_SHELL } from \"./DashboardPattern\";\nexport type {\n  DashboardPatternProps,\n  DashboardPanelOptions,\n  DashboardPanelTab,\n  DashboardGranularity,\n  DashboardMetric,\n  DashboardMetricId,\n  DashboardPeriod,\n} from \"./DashboardPattern\";"
      },
      {
        "name": "metricText.ts",
        "lines": 107,
        "head": "import { type ScorecardProps } from \"agentic-ds-kit\";\nimport type { DashboardMetric } from \"./dashboard-data\";\n\n/** \"Overdue · 14 invoices\" → \"Overdue\": the tile label without its count. */\nexport function shortName(label: string): string {\n  return label.split(\" · \")[0];\n}\n\n/**\n * The phone tile label: the name's first word and the count, if any. \"Collected in November\" →\n * \"Collected\", \"Overdue · 14 invoices\" → \"Overdue · 14\", \"Failed payments · 3\" → \"Failed · 3\".\n */\nexport function compactLabel(label: string): string {\n  const [name, ...rest] = label.split(\" · \");\n  const first = name.split(\" \")[0];\n  const count = rest.join(\" · \").match(/\\d[\\d,.]*/)?.[0];\n  return count ? `${first} · ${count}` : first;\n}\n\nconst MONTH_NAMES: Record<string, string> = {"
      }
    ],
    "requires": [
      {
        "id": "app-shell",
        "files": [
          {
            "name": "AppShellPattern.tsx",
            "lines": 1302,
            "head": "\"use client\";\n\nimport {\n  createContext,\n  Fragment,\n  isValidElement,\n  useContext,\n  useEffect,\n  useId,\n  useRef,\n  useState,\n  useSyncExternalStore,\n  type MouseEvent,\n  type ReactNode,\n  type RefObject,\n} from \"react\";\nimport {\n  AppHeader,\n  Button,\n  Command,"
          },
          {
            "name": "AppShellPattern.css",
            "lines": 395,
            "head": "/* Plain CSS, not a CSS Module: a turbopack \"*.css\" rule (stock in create-next-app)\n   turns modules into global CSS with no class map. The app-shell-pattern__ prefix keeps names unique. */\n\n/* Both layouts: a quieter brand, so the page title, not the product name, carries the weight. The\n   active row is the one accent: brand subtle fill, brand text and icon (SideNav's own cssVars). Drawers\n   are portaled, so the nav Drawer carries the same vars on its own class. */\n.app-shell-pattern--flat,\n.app-shell-pattern--inset,\n.app-shell-pattern__nav-drawer {\n  --appheader-title-size: var(--type-size-ui-lg);\n  --sidenav-item-active-background: var(--surface-brand-subtle);\n  --sidenav-item-active-text: var(--text-brand);\n  --sidenav-item-active-icon: var(--icon-brand);\n}\n\n/* Page title row: a little more room above the title than below it, so it reads as the page's top. */\n.app-shell-pattern--flat .layout-canvas > .layout-header,\n.app-shell-pattern--inset .layout-canvas > .layout-header {\n  padding-block-start: var(--space-5);\n}"
          },
          {
            "name": "app-shell.contract.json",
            "lines": 252,
            "head": "{\n  \"id\": \"app-shell\",\n  \"status\": \"stable\",\n  \"level\": \"template\",\n  \"role\": \"example\",\n  \"roleNote\": \"An example of what you can build from kit components. Start from it, change it, or ignore it; layout is your choice. Follow `must` (kit look and accessibility); `defaults` are this example's suggestions, change any of them.\",\n  \"delivery\": \"copy-in\",\n  \"add\": \"npx agentic-ds-kit add app-shell\",\n  \"import\": \"import { AppShellPattern } from \\\"@/components/patterns/app-shell\\\";\",\n  \"copyNote\": \"Not exported from agentic-ds-kit. add copies the source into your app (components/patterns/app-shell/) with this contract beside it. You own the copy: replace the demo data, rearrange or drop sections, and keep the `must` lines.\",\n  \"intent\": \"One layout option, as a copy-in example: AppHeader over SideNav + content when wide (>= --grid-breakpoint-md, 64rem; layout-shell / layout-app), in an inset (default: the rail and page panel space-inset-md in from every edge and apart) or flat (radius none, no gap) look. The wide rail collapses to icons (labels in tooltips, remembered for the browser session); a props nav can carry a workspace switcher (or a brand with a subtitle; a rail-subnav nav shows the brand mark on the rail and the switcher only in the Drawer), a quick actions field that opens the kit command menu (⌘K), Notifications as its first row with a panel at the sidebar's edge, a Projects group and an account menu at the bottom; an optional right work panel holds Tabs. Narrow, the SideNav moves into a left Drawer opened by a Menu Button at the start of AppHeader, and the work panel opens in a right Drawer (a bottom sheet below 30rem). header is optional: without it the shell is side nav only when wide (SideNav shows its brand header and toggle) and a minimal top bar (narrowHeader) holds the Menu Button only when narrow. Top bar only, side nav only, or neither are equally fine: compose AppHeader, SideNav, and Drawer yourself.\",\n  \"useWhen\": [\n    \"A product app needs persistent chrome: a top bar, a side nav, or both, that adapts to small screens\",\n    \"The nav should collapse to an icon rail to give the page more room\",\n    \"Pages need a secondary panel of details or activity beside the main content\"\n  ],\n  \"doNotUseWhen\": [\n    \"A single focused task with no app chrome (sign-in, onboarding) — use the sign-in or onboarding pattern\",\n    \"A temporary side task over the page — use kit Drawer on its own\",\n    \"Docs or catalog navigation — use DocsNav\""
          },
          {
            "name": "index.ts",
            "lines": 24,
            "head": "export {\n  AppShellPattern,\n  AppShellMenuButton,\n  AppShellRailToggle,\n  AppShellPanelToggle,\n  useAppShell,\n} from \"./AppShellPattern\";\nexport type {\n  AppShellHeader,\n  AppShellNav,\n  AppShellLayout,\n  AppShellProjects,\n  AppShellAccount,\n  AppShellWorkPanel,\n  AppShellSearch,\n  AppShellNotifications,\n  AppShellNotificationTab,\n  AppShellWorkspace,\n  AppShellPatternProps,\n  AppShellMenuButtonProps,"
          }
        ]
      }
    ]
  },
  {
    "id": "sign-in",
    "label": "Sign in",
    "main": "SignInPattern.tsx",
    "view": "sign-in",
    "state": "Sign in",
    "caption": "Run it in your app folder, then pass your own sign-in callbacks.",
    "files": [
      {
        "name": "SignInPattern.tsx",
        "lines": 503,
        "head": "\"use client\";\n\nimport {\n  useEffect,\n  useId,\n  useRef,\n  useState,\n  useSyncExternalStore,\n  type FormEvent,\n  type ReactNode,\n} from \"react\";\nimport { Avatar, Button, Card, Divider, Field, Input, InputOTP, type KitIcon } from \"agentic-ds-kit\";\nimport \"./SignInPattern.css\";\n\nexport type SignInMode = \"sign-in\" | \"sign-up\";\n\n/** credentials: email and password (and SSO). code: the one-time code from the user's app. */\nexport type SignInStep = \"credentials\" | \"code\";\n\n/** What went wrong (title) and what to do next (detail). A plain string still works. */"
      },
      {
        "name": "SignInPattern.css",
        "lines": 118,
        "head": "/* Plain CSS, not a CSS Module: a turbopack \"*.css\" rule (stock in create-next-app)\n   turns modules into global CSS with no class map. The sign-in-pattern__ prefix keeps names unique. */\n\n.sign-in-pattern__page {\n  display: grid;\n  place-items: center;\n  box-sizing: border-box;\n  width: 100%;\n  min-height: 100%;\n  padding: var(--space-section-sm) var(--space-4);\n  background: var(--surface-page);\n}\n\n/* Below --grid-breakpoint-sm (40rem; media queries cannot read var()) the card sits at the top\n   of a phone screen instead of the middle. */\n@media (width < 40rem) {\n  .sign-in-pattern__page {\n    align-items: start;\n  }\n}"
      },
      {
        "name": "index.ts",
        "lines": 10,
        "head": "export { SignInPattern } from \"./SignInPattern\";\nexport type {\n  SignInError,\n  SignInLastAccount,\n  SignInMode,\n  SignInPatternProps,\n  SignInProvider,\n  SignInStep,\n  SignInValues,\n} from \"./SignInPattern\";"
      },
      {
        "name": "sign-in.contract.json",
        "lines": 141,
        "head": "{\n  \"id\": \"sign-in\",\n  \"status\": \"stable\",\n  \"level\": \"template\",\n  \"role\": \"example\",\n  \"roleNote\": \"An example of what you can build from kit components. Start from it, change it, or ignore it; layout is your choice. Follow `must` (kit look and accessibility); `defaults` are this example's suggestions, change any of them.\",\n  \"delivery\": \"copy-in\",\n  \"add\": \"npx agentic-ds-kit add sign-in\",\n  \"import\": \"import { SignInPattern } from \\\"@/components/patterns/sign-in\\\";\",\n  \"copyNote\": \"Not exported from agentic-ds-kit. add copies the source into your app (components/patterns/sign-in/) with this contract beside it. You own the copy: replace the demo data, rearrange or drop sections, and keep the `must` lines.\",\n  \"intent\": \"Sign-in / sign-up page example: centred Card (title is the page h1) with the remembered account (Continue as …) or SSO on top, a Divider, Field-wrapped email and password, one primary action, and a one-time code step on InputOTP. Presentational: the app passes callbacks and moves the step.\",\n  \"contains\": [\n    \"card\",\n    \"field\",\n    \"input\",\n    \"inputotp\",\n    \"button\",\n    \"divider\",\n    \"avatar\"\n  ],"
      }
    ],
    "requires": []
  }
];
