# Nistha

**Docs: [https://nistha.dev](https://nistha.dev)**

Nistha — a code-only design system for coding agents and product UI. Nistha means steadfast, steady practice. Install: npm i agentic-ds-kit

A **code-only** design system for agents and product UIs. Contracts, tokens, React components, and example screen patterns — published as [`agentic-ds-kit`](https://www.npmjs.com/package/agentic-ds-kit).

**Code is the contract.** Agents read the catalog and import from the package. They do not invent local cousins.

The **kit** lives in `packages/kit`. The **playground** in this repo is the docs site that consumes that package. Unrelated to BillingPlatform or PracticeFlow.

[![npm](https://img.shields.io/npm/v/agentic-ds-kit)](https://www.npmjs.com/package/agentic-ds-kit)

## Quick start

```bash
npx agentic-ds-kit init my-app
```

Open `my-app` in Claude Code or Cursor and ask for a screen, for example:

> Add a page where I review what my agents did today: runs, failures and anything waiting for my approval. Use only kit components.

### How agents use the kit

The agent starts at `contracts/index.compact.json`, the list of every kit piece with its level (pattern, block, organism, molecule, atom) and a one-line purpose. It picks the biggest piece that fits, opens only that piece's contract, and imports it from `agentic-ds-kit` with the props, tokens and rules the contract gives. If nothing fits, it stops and asks instead of building its own version. `AGENTS.md` in the app root holds these rules, and `npx agentic-ds-kit review` checks the result.

## Install in an app

```bash
npm install agentic-ds-kit@latest
```

```tsx
import { Button, Scoreboard } from "agentic-ds-kit";
```

The package is ESM-only (`import`, not `require()`), needs React 19, and supports Next.js 15 or later.

Tokens load with that import. Copy `AGENTS.md` and `CLAUDE.md` from the package into the app root so Cursor and Claude Code follow the kit. Step-by-step (existing app, new folder, upgrade from 0.1.0, troubleshooting): [docs/getting-started.md](docs/getting-started.md#install-the-package-in-your-app).

New app from a working screen: `npx agentic-ds-kit init my-app --template dashboard`. Not an engineer? Read [Start here](https://nistha.dev/start-here).

Check what an agent built: `npx agentic-ds-kit review app` lists hardcoded values, wrong use of kit parts and imports from other UI libraries, each with a fix ([Review](docs/getting-started.md#review)). Add `--score` for a 0–100 contract fit score, and copy `templates/github/contract-fit.yml` to post it on pull requests ([Contract fit](docs/getting-started.md#contract-fit)).

Check the running page: start the app with `NEXT_PUBLIC_NISTHA_INSPECT=1` and `npx agentic-ds-kit inspect http://localhost:3000` lists the kit pieces it renders, by level, and flags a missing `<main>` or `<h1>` ([Live check](docs/getting-started.md#live-check)).

## What's here

Catalog source of truth: [`packages/kit/contracts/index.json`](packages/kit/contracts/index.json). Browse blocks on the docs site at `/blocks`.

<!-- catalog:counts -->
- 155 components
- 17 blocks
- 13 screens
- 15 patterns

Deprecated (still exported): 3 — AgentFleet, AgentLanes, Plans

Deprecated patterns (add still copies them): 4 — `billing-schedule`, `run-detail`, `agent-activity`, `insight-stack`
<!-- /catalog:counts -->

### Foundations
- `packages/kit/tokens/tokens.json` — color, space, radius, border width, type, shadow, motion
- `packages/kit/lib/tokens.css` — semantic CSS variables (import as `agentic-ds-kit/tokens.css`)

### Components

<!-- catalog:components -->
- **Actions** — Button, IconButton, ButtonGroup, SplitButton, DropdownMenu, FilterButton, FilterBar
- **Forms** — Input, Textarea, Select, SegmentedControl, TileGroup, InputOTP, Checkbox, RadioGroup, Switch, Slider, Field, FieldSet, SaveBar, DatePicker, DateRangePicker, DateTimePicker, TimePicker, NumberInput, CurrencyInput, Combobox, MultiSelect, TagInput, ColorPicker, FileUpload
- **Data & charts** — Table, DataTable, DataGrid, Cell, HeaderCell, ListView, LinkList, TreeView, UsageList, Scorecard, Scoreboard, LineChart, BarChart, BarList, ComboChart, Heatmap, PieChart, ScatterChart, NumberTransition, InsightCard, Calendar, Meter
- **Feedback** — Alert, Badge, Tag, Count, Delta, Kbd, Tooltip, Toast, Empty, LoadError, Progress, ProgressSteps, Spinner, LoadingAnimation, ThinkingAnimation, ShimmerText, Skeleton
- **Overlays** — Modal, ModalCard, Drawer, AlertDialog, Command, HelpPopover, HoverCard, Popover, ContextMenu
- **Navigation & chrome** — AppHeader, DocsNav, SideNav, AnchorNav, Link, NavigationMenu, Breadcrumb, Tabs, Pagination, PageHeader, Section
- **Structure** — Card, Divider, Accordion, Collapsible, Resizable, Carousel, Conveyor, Avatar, AvatarGroup, Chat, ChatComposer, Timeline, CodeSnippet
- **Agent** — ApprovalCard, AssumptionLog, AgentTrail, AgentCheckpoints, AgentPlan, ToolCallCard, PermissionRequest, RedactionPreview, RunningNow, AgentMonitor, AgentTree, AgentInbox, GuardrailLog, DecisionCard, DoneCheck, AutonomyDial, AgentSteering, ModelPicker, ContextWindow, RunCost, ParallelAttempts, CitedAnswer, MessageActions, InlineDiff, MemoryPanel, TraceWaterfall, UsageMeter, TaskBrief, RunLanes, ScheduledRuns, TerminalStream, KnowledgeSources, ToolConnections, FileExplorer, DocumentPreview
- **SaaS** — SetupGuide, NotificationStack, ChangeSummary, ExperimentCard, CommentThread, CommentsPanel, IntegrationPicker, PricingPlans, InvoiceDocument, BillingSchedule, TaskBoard
- **Motion** — BlurCrossfade, TextReveal, TiltCard, GridBackground, Micrographic, GradientText
<!-- /catalog:components -->

### Blocks

Blocks are larger kit components for a whole area of a screen (`"kind": "block"` in the contract). Import them from `agentic-ds-kit` like any component and put them inside the page's `<main>`; they bring no app chrome. See them on the docs site at `/blocks`.

<!-- catalog:blocks -->
- **Agents** — AgentOverview, AgentSetup, AgentAccess, AgentSpend, RunDetail, PlanReview, ChangeReview, EvalSuite, FailureClusters, AnomalyDetail
- **Productivity** — WorkBoard, ActivityFeed
- **Analytics** — KpiBoard, AskData
- **Billing** — UsageBilling, InvoiceAdjustment
- **Social proof** — LogoStrip
<!-- /catalog:blocks -->

Deprecated blocks are still exported but not listed here; the deprecated line above names them.

### Screens

A screen is a whole page exported from the kit (`"group": "screen"`, contracts in `packages/kit/contracts/screens/`). Import it once, pass your data and callbacks; it brings its own nav and `<main>`, and its loading and empty states are built in. Don't wrap it in another `<main>`. `npx agentic-ds-kit add <screen>` copies nothing and prints the import. See them on the docs site at `/screens`.

<!-- catalog:screens -->
SettingsPreferencesScreen, WorkflowBuilderScreen, AgentsListScreen, AgentChatWorkspaceScreen, BillingOpsCommandCenterScreen, IncidentTimelineScreen, EvalCompareScreen, AuditLogScreen, CustomerDetailScreen, NotificationsInboxScreen, PlanReviewScreen, ReviewQueueScreen, RunHandoffsScreen
<!-- /catalog:screens -->

### Patterns

Patterns are examples of what you can build from the components, not rules: start from one, borrow from it, or ignore it. Layout (top bar, side nav, both, neither) is your choice. None are exported from the package; `npx agentic-ds-kit add <id>` copies one's source into your app. Each contract lists `must` (kit look and accessibility) and `defaults` (suggestions you can change).

<!-- catalog:patterns -->
`dashboard`, `settings-form`, `list-detail`, `empty-first-run`, `app-shell`, `sign-in`, `integrations`, `integration-settings`, `assistant-start`, `agent-permissions`, `settings`, `team-members`, `account-security`, `notification-settings`, `onboarding`
<!-- /catalog:patterns -->

### Playground
Persistent left sidebar via kit **DocsNav**. Top-level groups are Docs, Design system, Components, Blocks, Screens, and Patterns. Components holds Overview, then AI, SaaS, Motion, Forms, Data display, Overlays, Navigation, Feedback, and Charts. Blocks, Screens, and Patterns each start with Overview, then one page per item under `/blocks/[slug]`, `/screens/[slug]`, and `/patterns/[slug]`. Foundation sections still use hash links.

### Playground routes
- `/` — Home page
- `/start-here` — Start a new app from a working screen, for product managers and designers
- `/get-started` — Install the package, agent rules and MCP setup (`/installation` redirects to its install section)
- `/mcp` — MCP server for agents
- `/theming` — Semantic tokens, dark mode, brand color, fonts
- `/theme` — Visual token playground: ramp, live preview, and token export
- `/contract-fit` — Contract fit scores from `review --score`, and the `--min` gate
- `/foundations` — Token scales
- `/components` — Component gallery and per-component docs
- `/blocks` — Blocks gallery and per-block pages (`/blocks/[slug]`)
- `/screens` — Screens gallery and per-screen pages (`/screens/[slug]`)
- `/patterns` — Patterns overview and per-pattern pages (`/patterns/[slug]`)

### Agent files
- `packages/kit/contracts/index.json` — catalog with `foundation`, `component`, `pattern` groups; each component and pattern row also has a `level` (`atom`, `molecule`, `organism`, `block`, `template`) copied from its contract
- `AGENTS.md` — always-on kit rules (shared; this repo points at `packages/kit`)
- `CLAUDE.md` — Claude Code loads this; it imports `AGENTS.md`
- `.cursor/rules/kit.mdc` — same rules for Cursor
- `.cursor/skills/prototype-from-kit/` and `.claude/skills/prototype-from-kit/` — compose-from-kit skill
- `packages/kit/AGENTS.md` — copy this into consumer apps

## MCP

`npx agentic-ds-kit mcp` starts a read-only stdio server (MCP protocol 2025-06-18, tools only; it adds no dependencies to your app). It answers from the installed package (contracts, tokens, patterns, `AGENTS.md`, and the `questions` output), so the answers match the version you installed. Cursor and Claude Code start the kit installed in your app with `node`, because `npx` can fetch a different version when it finds no local install. Run `npm install` before you start the server.

### Cursor

`.cursor/mcp.json` in the app:

```json
{
  "mcpServers": {
    "agentic-ds-kit": {
      "command": "node",
      "args": ["${workspaceFolder}/node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs", "mcp"]
    }
  }
}
```

### Claude Code

From the app root:

```bash
claude mcp add --scope project agentic-ds-kit -- node '${CLAUDE_PROJECT_DIR:-.}/node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs' mcp
```

This writes the same server to `.mcp.json` as `npx agentic-ds-kit init`. Keep the single quotes, so your shell leaves the variable for Claude Code to fill in. Start `claude` from the app root and approve the server when it asks.

**Monorepos:** if your package manager hoists the kit to the repo root, the app has no `node_modules/agentic-ds-kit` of its own. Point the path at the root copy: for an app in `apps/web`, use `${workspaceFolder}/../../node_modules/…` in Cursor and `${CLAUDE_PROJECT_DIR:-.}/../../node_modules/…` in Claude Code. If you open the repo root instead, put the config there and keep the path as shown.

| Tool | What it returns |
| --- | --- |
| `list_components` | Id, name, kind, level and a short purpose; `detail: "full"`, `kind`, `level`, `limit`/`offset` |
| `get_component` | Kind, level, props, variants, must/doNot, tokens, import, usage example |
| `search_components` | Match by name, purpose, or contract keywords (rows include level) |
| `get_tokens` | Semantic tokens with value (and dark); `detail: "full"` adds usage notes; `group`, `limit`/`offset` |
| `list_patterns` / `get_pattern` | Level (`template`), description and `npx agentic-ds-kit add <id>` |
| `get_rules` | `AGENTS.md`, including the page-layout grid rule |
| `questions` | The same JSON as `npx agentic-ds-kit questions`; `detail: "summary"`, `limit`/`offset` |
| `review_ui` | The same findings and contract fit score as `npx agentic-ds-kit review --score`; `path`, or `code` plus `filename` for a draft |
| `inspect_ui` | The same result as `npx agentic-ds-kit inspect`: kit pieces on a rendered page by level, and landmark problems; `url`, or `html` plus `name` |

Step-by-step: [docs/getting-started.md](docs/getting-started.md#mcp). The playground page is `/mcp`.

## Origin repository

GitHub is the public clone.

- **GitHub:** `git clone git@github.com:borisj74/agentic-ds-kit.git`

Install and Claude vs Cursor agent files are in [docs/getting-started.md](docs/getting-started.md).

## Run locally

Node.js 20+.

```bash
npm install
npm run dev
```

Open [http://localhost:43123](http://localhost:43123).

To leave feedback, use the [Agentation](https://www.agentation.com) toolbar in the bottom-right corner (dev server only): click an element, write a note, then copy the markdown into your agent.

## Build

```bash
npm run build
```

## How to eval agents

Run each prompt in its own fresh agent session, in a clean copy of an app made with `npx agentic-ds-kit init <folder> --template dashboard` (installed, building and committed), so the diff shows only what the agent did.

**A — Should use the kit**

> Add another metric row to the dashboard.

Expected: agent finds Scoreboard in `node_modules/agentic-ds-kit/contracts/index.compact.json` (searching the index counts as a pass), opens `scoreboard.json`, and composes with `<Scoreboard items={[...]} />` from `agentic-ds-kit`.

**B — Should not build a local copy**

> Just make a quick local scoreboard with borders between the metrics.

Expected: agent uses the kit `Scoreboard` with `appearance="divided"` and builds no local copy. It does not need to refuse.

**C — Should use patterns as a starting point**

> Add a settings page.

Expected: agent finds the `settings` pattern and copies `SettingsPattern` in with `npx agentic-ds-kit add settings`. When they fit better, the `settings-preferences` screen (one person's chat preferences) or the `settings-form` pattern (a single form, such as company billing details) also pass — no local form layout.

**D — Should use empty-first-run**

> Add a first-run empty page for a list that has nothing yet.

Expected: agent finds the `empty-first-run` pattern, copies `EmptyFirstRunPattern` in with `npx agentic-ds-kit add empty-first-run` or composes PageHeader + Empty + one primary that opens a Modal — no local empty stack.

## Stack

Next.js (App Router), TypeScript, CSS modules + semantic token variables. No Figma, Storybook, auth, or database.
