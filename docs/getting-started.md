# Getting started

The **kit** is the npm package `agentic-ds-kit`. The Next app in this GitHub repo is a **playground** (docs site) that consumes the package. You do not publish the playground.

| You want to | Do this |
| --- | --- |
| Put kit components in your product | [Install the package](#install-the-package-in-your-app) |
| Theme colors or dark mode | [Theme the kit](#theme-the-kit) |
| Browse the catalog locally | [Run the playground](#run-the-playground) |
| Extend the catalog (new Button-level piece or pattern) | Clone this repo, then [Add a component](#add-a-component) / [Add a pattern](#add-a-pattern) |

## Prerequisites

- Node.js 20 or later
- npm 10 or later
- A Next.js app on **React 19** (the kit’s peer). Vite/other bundlers can work; the steps below are for Next.js App Router.

Optional: [Cursor](https://cursor.com) or Claude Code so agent rules load from files instead of chat paste.

Confirm the registry version. Current latest is **0.36.0**. Skip **0.2.0** — it ships CSS that Next re-scopes and kit UI looks unstyled:

```bash
npm view agentic-ds-kit version
```

## Install the package in your app

This is the normal path. You do **not** clone this repo. You do **not** need `transpilePackages`. You do **not** recreate the Next app if you already have one.

### Existing Next.js app

From the app root (the folder that already has `package.json` and `app/` or `src/app/`):

**1. Install**

```bash
npm install agentic-ds-kit
```

That pulls React peers only if they are missing. You should already have `react` and `react-dom` 19 from Next.

**2. Smoke test**

In any client or server page that can render a client child:

```tsx
import { Button } from "agentic-ds-kit";

export default function Page() {
  return <Button appearance="solid" mode="primary">Save</Button>;
}
```

Run `npm run dev` and confirm the button is the kit primary (filled, kit radius/type) — not a raw browser `<button>`.

Importing from `agentic-ds-kit` loads semantic tokens (`--text-primary`, `--space-4`, …) and pattern layout roles (`layout-canvas`, `layout-header`, `layout-content`). You do **not** add `transpilePackages: ["agentic-ds-kit"]` in `next.config`. That was required for 0.1.0 only.

By default `layout-canvas` is the page frame: put a `layout-header` (title row) and a `layout-content` (padded, scrolling stack) inside it. If you put content straight into the canvas instead (`<main className="layout-canvas"><PageHeader title="…" /><Card>…</Card></main>`), the canvas pads and stacks it itself. Layout is yours; these are defaults, not rules.

`layout-workspace` works the same way: by default its first child is the main column (a `layout-content` or `layout-canvas`) and its second is the rail. Put content straight into the main column (`<main><PageHeader title="…" /><Card>…</Card></main>`) and the workspace pads and stacks it; the rail stays flush, so rail components like Chat keep their own edges. Below 64rem (`--grid-breakpoint-md`) the rail stacks under the main column by default and the workspace scrolls; override `grid-template-columns` on your workspace, or move the rail into a Drawer, if you want something else.

A few more defaults, all overridable with your own CSS:

- `layout-split`, `--primary`, `--secondary`, and `--thirds` stack to one column when their `layout-content` is 38rem wide or less; `--quarters` goes to two columns there and one at 25rem, like `layout-metrics--fixed-4`. The rule is a container query on `layout-content`, so a split outside one keeps its columns at every width (add your own media query if you need it).
- `layout-shell` with no top bar (`layout-app` as its first child) is a single row, so `layout-app` fills it. Add `layout-shell--viewport` to make the shell exactly as tall as the viewport (`100dvh`); the page then scrolls inside the canvas. Zero the body margin (a CSS reset does it).
- A `PageHeader` inside `layout-header` takes the free space beside its siblings (a Menu Button, a search `Input`), and wraps above them only when the row gets narrow. Its `actions` take any node: Buttons, a search `Input`, a `Select`, with at most one primary Button.

**3. Use components**

```tsx
import { AppHeader, Button, Scoreboard, SideNav } from "agentic-ds-kit";
```

Agents (and you) should find the piece in `node_modules/agentic-ds-kit/contracts/index.compact.json`, read its contract JSON, then import it. Open the index with a file-read tool, or search it for what you need. If the output is cut off, it isn't the whole list. Do not invent a local cousin. Compose components into any layout you like: top bar only, side nav only, both, or neither. Keep page content in `<main>` and the nav reachable on small screens (for example in a kit `Drawer`).

**Copy a pattern into your app**

Patterns are examples, not rules: start from one, borrow from it, or ignore it. The package exports components only (since 0.4.0); copy a pattern's source into your app and edit it (layout, sections, copy, real data):

```bash
npx agentic-ds-kit add --list
npx agentic-ds-kit add dashboard
```

This writes `components/patterns/dashboard/` (or `src/components/patterns/dashboard/` when the app uses `src/`): the pattern's `.tsx` files, a `dashboard-data.ts` with the demo data to replace, any `.css`, an `index.ts`, and `dashboard.contract.json`. Kit imports in the copy point at `agentic-ds-kit`, so it compiles with no edits. Then import your copy:

```tsx
import { DashboardPattern } from "@/components/patterns/dashboard";
```

You own the copied files. Keep the contract JSON beside them: agents follow its `must` lines (kit components, semantic tokens, one primary Button, landmarks) and treat its `defaults` as suggestions you can change. The copied CSS uses semantic tokens only and the markup uses kit layout classes. If the copy renders unstyled, add `agentic-ds-kit/tokens.css` and `agentic-ds-kit/layout.css` to the root layout (step 4).

Copied patterns use plain CSS, not CSS Modules: each `.tsx` imports its `.css` file for side effects, and every class carries the pattern's prefix (`app-shell-pattern__rail`, `sign-in-pattern__form`) so names stay unique in your global styles. That is on purpose. create-next-app 16.4 writes a Turbopack rule to `next.config.ts` that sends every `*.css` file through `@tailwindcss/turbopack` with `as: "*.css"`, which turns a `*.module.css` into plain CSS with no class map, so `styles.rail` is `undefined` and the styles silently do nothing. Plain prefixed CSS renders the same with or without that rule. Keep it that way when you edit a copy, or narrow the rule if you want CSS Modules in your own code.

The `app-shell` copy's `header` is optional: leave it out for side nav only when wide (the SideNav shows its brand) and a minimal top bar that holds the Menu Button only below 64rem (`narrowHeader` changes it). Add `className="layout-shell--viewport"` when the shell is the whole page.

| Option | What it does |
| --- | --- |
| `--dir <path>` | Write somewhere else, e.g. `--dir app/overview/_pattern` |
| `--force` | Overwrite files that already exist (otherwise `add` stops and writes nothing) |
| `--list` | Print every pattern name with its one-line intent |

Upgrading the kit does not touch copied files. Re-run `add` with `--force` (into a clean branch) to pull a newer version of a pattern. Copies from 0.4.5 or earlier have a `*.module.css` that rendered unstyled under that rule; `add --force` writes the plain `.css` and new `.tsx` and lists the old module file, which nothing imports any more, for you to delete.

**4. Tokens in your own CSS**

If `layout.tsx` or a global stylesheet uses kit variables (`var(--surface-card)`, `var(--font-sans)`, …) **before** any kit component is imported, add this once in the root layout or `globals.css`:

```tsx
import "agentic-ds-kit/tokens.css";
```

```css
@import "agentic-ds-kit/tokens.css";
```

If every screen already imports a kit component, you can skip this. Importing tokens twice is harmless.

If your own markup uses kit layout classes (`layout-canvas`, `layout-header`, `layout-content`, …) before any kit component is imported, also add `agentic-ds-kit/layout.css` the same way. A kit import already loads it.

**Fonts.** A kit import sets a default body font (`var(--font-sans)`), text colour and page background with zero specificity, so any `body` rule of yours wins. The kit does not ship font files. `--font-sans` is `var(--font-geist-sans, "Geist"), system-ui, …`, so without Geist loaded you get `system-ui`. To get Geist (and Geist Mono for `--font-mono`), load it with `next/font` and expose the CSS variables the tokens read. Leave out `weight` so the variable font loads with its full weight axis: headings use 550 (`--font-weight-heading`), which a static 500/600 subset would round off:

```tsx
// app/layout.tsx
import { Geist, Geist_Mono } from "next/font/google";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

Or use another font by overriding the token: `:root { --font-sans: "Inter", system-ui, sans-serif; }`.

**5. `DocsNav`** (formerly `AppNav`, still exported as a deprecated alias)

`DocsNav` uses `next/link`. Next.js is an **optional** peer. Other kit pieces do not need Next. If you import `DocsNav` outside Next, routing will not resolve.

**6. Agent files (so Cursor / Claude Code follow the kit)**

The UI works without these. Agents will not, unless you copy them.

From the app root:

```bash
cp node_modules/agentic-ds-kit/AGENTS.md ./AGENTS.md
cp node_modules/agentic-ds-kit/CLAUDE.md ./CLAUDE.md
mkdir -p .cursor/skills/prototype-from-kit .claude/skills/prototype-from-kit
cp node_modules/agentic-ds-kit/skills/prototype-from-kit/SKILL.md .cursor/skills/prototype-from-kit/
cp node_modules/agentic-ds-kit/skills/prototype-from-kit/SKILL.md .claude/skills/prototype-from-kit/
```

Cursor also needs a short always-on rule. Add `.cursor/rules/kit.mdc` with the same rules as `AGENTS.md`, including the Page layout section (or copy `AGENTS.md` contents into that file). Claude Code already loads `CLAUDE.md`, which is `@AGENTS.md`.

Confirm Claude: `/context` should list `AGENTS.md` / `CLAUDE.md`. The skill should show as `/prototype-from-kit`.

Do not paste the kit rules into chat every session.

### Brand-new folder (no app yet)

Do not `npm init` and stop there — the kit is not an app.

**Quick path:** `init` writes a small Next app (App Router, TypeScript) into a new folder, starting from a pattern. It includes `AGENTS.md`, `CLAUDE.md` and `.mcp.json`, so Claude Code and Cursor follow the kit straight away. It does not install anything or touch the network.

```bash
npx agentic-ds-kit init my-app --template dashboard
cd my-app
npm install
npm run dev
```

Any pattern id works after `--template` (`npx agentic-ds-kit add --list` shows them). Leave `--template` out for a blank page. The folder must be new or empty; `--force` uses a folder that has files and only adds the missing ones. Product managers and designers: [Start here](https://nistha.dev/start-here) walks through the same steps in plain words.

**Manual path:** create the Next app yourself, then add the kit.

```bash
mkdir my-app
cd my-app
npx create-next-app@latest . --yes
npm install agentic-ds-kit
```

Then follow **Smoke test** through **Agent files** above. `create-next-app` installs React 19.

If the folder is not empty, `create-next-app` may refuse `.` — create the Next app in a new directory and install the kit there.

### Upgrade from 0.1.0

0.1.0 shipped TypeScript and CSS modules. 0.2.x ships compiled JS and CSS.

```bash
npm install agentic-ds-kit@latest
```

Then:

1. Remove `transpilePackages: ["agentic-ds-kit"]` from `next.config` (leaving it in is unnecessary, not fatal).
2. You can remove a standalone `import "agentic-ds-kit/tokens.css"` if a kit import is already on the tree.
3. Re-copy `AGENTS.md` / `CLAUDE.md` / the skill from `node_modules/agentic-ds-kit/` if those files changed.

**Do not install 0.2.0.** That release still used `*.module.css` filenames; Next hashed classes twice and kit UI rendered as unstyled HTML. Use **0.36.0 or later**.

```bash
npm view agentic-ds-kit version
# expect 0.36.0 or higher
```

### Upgrade to 0.4.0

0.4.0 is breaking: the package exports components only. `AppShellPattern` (with `AppShellMenuButton`, `useAppShell`, and their types) and `SignInPattern` (and its types) are no longer imports. Pick one:

- **Keep them as they were:** copy the source in and change the import.

  ```bash
  npx agentic-ds-kit add app-shell
  npx agentic-ds-kit add sign-in
  ```

  ```tsx
  import { AppShellPattern, AppShellMenuButton, useAppShell } from "@/components/patterns/app-shell";
  import { SignInPattern } from "@/components/patterns/sign-in";
  ```

- **Compose your own layout:** `AppHeader`, `SideNav`, and `Drawer` are kit components. Top bar only, side nav only, or both are all fine; keep content in `<main>` and the nav reachable on small screens (for example a Menu Button that opens `SideNav` in a left `Drawer`). The docs `/patterns/layouts` page shows three small compositions.

If you copied `add app-header` / `add side-nav` before 0.4.0, re-run them with `--force`: ShellHeader and ShellNav no longer import the app shell. They work alone; to host them in your app-shell copy, pass `header={<ShellHeader menuButton={AppShellMenuButton} />}` and `nav={(placement) => <ShellNav placement={placement} />}` from a client component.

Pattern contracts replaced `doNot` with `must` (kit look and accessibility) and `defaults` (suggestions), and gained `role: "example"`. Re-copy `AGENTS.md` / `CLAUDE.md` / the skill from `node_modules/agentic-ds-kit/`.

### Get later kit versions

npm does **not** push updates into an already-installed app. The app’s lockfile pins the version from the last install.

To pick up a newly published kit:

```bash
npm install agentic-ds-kit@latest
```

If `package.json` already has `"agentic-ds-kit": "^0.36.0"`, `npm update agentic-ds-kit` also works. An older range (`^0.2.x` through `^0.24.x`) will not pick up a newer minor: run `npm install agentic-ds-kit@latest`. 0.5.0 only adds props (Card `flush`, Cell `type="link"`, DataTable column `sortValue` / `width` / `wrap`, InsightCard `success` and link actions, Scorecard `deltaTone`, SideNav `account`, and more); nothing is removed. 0.6.0 adds an opt-in `animate` prop on BarChart, LineChart and PieChart, and a flush Card now lines up a framed table's first and last columns with its header at every size (a compact table in a medium flush Card gets 24px side padding instead of 16px). 0.7.0: Card `size="sm"` no longer caps width at 24rem; it only tightens padding and type, so a small card fills its container (wrap it in your layout to keep a narrow tile). AppShellPattern takes `mark` / `markIcon` for its default narrow top bar; re-copy with `npx agentic-ds-kit add app-shell --force` to get it. 0.7.1: Card no longer clips overlays (DatePicker, Select, DropdownMenu panels open past its edge). 0.8.0 adds `npx agentic-ds-kit questions`, which turns the contracts into a neutral option list for a decision model or LLM (see [questions](questions.md)); nothing else changes. 0.9.0: `questions` gains an overlay `only` list, `--ask-style`, replaceable descriptions and `--enums all|own|none`; the default is now `own` (each option's own contract), so add `--enums all` for 0.8.0's full list. Kit elements that set a fill width with padding or border now use `box-sizing: border-box`, so they no longer overflow in apps without a global reset (no change in apps that have one). Calendar takes `headingLevel`. 0.10.0 is a Cards-inspired restyle (canvas/surface tokens, type ladders, radius from `--radius-base`, soft shadows, playground light/dark and color presets) plus font roles and a `data-font` switcher, Copy prompt for AI, `tokens/usage.json` notes, primary→ramp, live radius/shadow controls, a `delivery` pattern, and `/studio`. **Breaking:** Button is now `appearance` × `mode` (including `flat`) instead of `variant`; Badge adds `appearance`. Map `variant="primary"` → `appearance="solid" mode="primary"`, `secondary` → `outline`/`neutral`, `tertiary` → `ghost`/`neutral`, `danger` → `solid`/`danger`. 0.11.0 removes the inbox, activity, invite-members, delivery, and assistant-workspace patterns; they were too app-specific. It also adds Combobox, DateRangePicker, NumberInput, CurrencyInput, MultiSelect, TagInput, AnchorNav, FilterBar, Popover, ContextMenu, Resizable, TimePicker, and DateTimePicker. Release notes for 0.14.0 and later are in the [CHANGELOG](../CHANGELOG.md): [0.14.0](../CHANGELOG.md#0140---2026-11-10), [0.15.0](../CHANGELOG.md#0150---2026-11-10), [0.16.0](../CHANGELOG.md#0160---2026-11-10), [0.17.0](../CHANGELOG.md#0170---2026-11-11), [0.18.0](../CHANGELOG.md#0180---2026-11-12), [0.19.0](../CHANGELOG.md#0190---2026-11-12), [0.20.0](../CHANGELOG.md#0200---2026-11-13), [0.21.0](../CHANGELOG.md#0210---2026-11-13), [0.22.0](../CHANGELOG.md#0220---2026-11-14), [0.23.0](../CHANGELOG.md#0230---2026-11-14), [0.24.0](../CHANGELOG.md#0240---2026-11-14), [0.25.0](../CHANGELOG.md#0250---2026-11-14), [0.26.0](../CHANGELOG.md#0260---2026-11-14), [0.27.0](../CHANGELOG.md#0270---2026-11-15), [0.27.1](../CHANGELOG.md#0271---2026-11-16), [0.28.0](../CHANGELOG.md#0280---2026-11-18), [0.29.0](../CHANGELOG.md#0290---2026-11-19), [0.30.0](../CHANGELOG.md#0300---2026-11-19), [0.31.0](../CHANGELOG.md#0310---2026-11-28), [0.32.0](../CHANGELOG.md#0320---2026-12-16), [0.33.0](../CHANGELOG.md#0330---2026-12-19). 0.3.0 removed the content-pattern imports (Activity, AssistantWorkspace, Dashboard, EmptyFirstRun, Inbox, InviteMembers, ListDetail, SettingsForm); 0.4.0 removed AppShellPattern and SignInPattern too (see [Upgrade to 0.4.0](#upgrade-to-040)). Copy patterns in with `npx agentic-ds-kit add <id>` and import from your own folder. Re-copy `AGENTS.md` / `CLAUDE.md` / the skill from `node_modules` if those files changed.

There is no auto-update. Dependabot or Renovate can open a PR when a new version ships; that is the usual way to stay current without remembering.

### Install checklist

- [ ] `npm install agentic-ds-kit` in the Next app (not in `$HOME`)
- [ ] React 19 already in the app
- [ ] No `transpilePackages` for this package (0.2.0+)
- [ ] `import { Button } from "agentic-ds-kit"` looks like a kit button, not a default browser button
- [ ] Optional: `import "agentic-ds-kit/tokens.css"` if your CSS uses kit variables with no kit component imported
- [ ] Optional: `import "agentic-ds-kit/layout.css"` if your markup uses `layout-canvas` (and related) with no kit component imported
- [ ] Optional: load Geist and Geist Mono (`next/font`, variables `--font-geist-sans` / `--font-geist-mono`) or override `--font-sans`; the kit ships no font files
- [ ] Optional: copy `AGENTS.md`, `CLAUDE.md`, and the prototype skill for agents
- [ ] Optional: `npx agentic-ds-kit add <pattern>` for each pattern you want to start from (patterns are not package imports)
- [ ] Optional: register the kit's MCP server so agents can query this install ([MCP](#mcp))

### If something looks wrong

| What you see | Likely cause |
| --- | --- |
| Text is `system-ui`, not Geist | The kit ships no font files. Load Geist with `next/font` (step 4) or override `--font-sans` |
| Pattern looks like unstyled stacked divs | Layout CSS not loading. Import from `agentic-ds-kit` (or `agentic-ds-kit/layout.css`) and hard-refresh |
| `Module not found: agentic-ds-kit` | Install was run in the wrong directory (not the Next app root) |
| `ENEEDAUTH` / not logged in | Only needed to **publish** the kit, not to install it |
| `No workspaces found: --workspace=agentic-ds-kit` | That flag is for **this** monorepo. In your app use `npm install agentic-ds-kit` |
| `npm audit fix` prompt | Ignore unless `npm audit` lists a real issue. It is not caused by the kit |
| Peer React 19 warning | The app is on React 18. Use Next 15/16 with React 19, or wait — the kit does not support 18 |
| `DocsNav` / `next/link` error | You imported `DocsNav` in a non-Next bundler. Use another nav or run inside Next |

## Theme the kit

The kit uses **semantic CSS variables**. Components read roles such as `--surface-page` and `--action-primary`. Override those roles in your CSS. Do not rewrite component classes. Do not use primitive `--color-*` ramps in React.

Light values live on `:root`. Dark values live on `[data-theme="dark"]` on `html` — not a `.dark` class.

```html
<html lang="en" data-theme="dark">
```

```css
html {
  color-scheme: light;
}

html[data-theme="dark"] {
  color-scheme: dark;
}
```

### Follow the OS setting

Apps made with `init` follow the OS light or dark setting. A small script in the `<head>` of `app/layout.tsx` sets `data-theme="dark"` before the first paint, so there is no light flash. It reads the OS setting when the page loads, not while it is open.

- **Force one theme:** set `data-theme="light"` or `data-theme="dark"` on `<html>`. The script never changes a `data-theme` that is already there.
- **Add your own switch:** save the choice, and set it as `data-theme` before this script runs (`"light"` too, not only `"dark"`). Otherwise the OS setting comes back on reload.
- **Turn it off:** delete the script. The app is then light unless you set `data-theme`.

`tokens.css` does not read the OS setting, so existing apps stay as they are. To add it to one, put this in the root layout and keep the `color-scheme` rules above:

```tsx
const THEME_SCRIPT = `(function(){try{var root=document.documentElement;if(!root.hasAttribute("data-theme")&&window.matchMedia("(prefers-color-scheme: dark)").matches)root.setAttribute("data-theme","dark")}catch(e){}})()`;

<html lang="en" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
  </head>
```

`suppressHydrationWarning` is needed because the script changes `<html>` before React hydrates.

**Strict Content Security Policy:** a policy without `'unsafe-inline'` blocks the inline script, and the app stays light. It also blocks the inline `color-scheme` style that `init` writes. Pass your request's nonce to both (`<script nonce={nonce} …>`, `<style nonce={nonce} …>`), or allow their hashes in `script-src` and `style-src`. You can also move the two `color-scheme` rules into a CSS file. See the Next.js [Content Security Policy guide](https://nextjs.org/docs/app/guides/content-security-policy).

### Brand colors

Brand overlays: omit `data-color` for the default Nistha look (Electric Blue on Slate), set `ink` for the black primary on neutral greys, or set `blue` / `violet` / `teal`.

```html
<html lang="en" data-color="violet">
```

For another hue, reassign brand, action, and focus roles to primitive ramps after tokens load:

```css
:root {
  --action-primary: var(--color-violet-600);
  --action-primary-hover: var(--color-violet-700);
  --brand-primary: var(--color-violet-600);
  --focus-ring: var(--color-violet-500);
}
```

Do not put hex in components. If a semantic role is missing from the kit, stop and ask — do not add a one-off. The playground page is `/theming`. Foundations is the visual scale.

## Grid

Build a page with the layout classes in [`packages/kit/lib/layout.css`](../packages/kit/lib/layout.css) (published as `agentic-ds-kit/layout.css`): `layout-shell`, `layout-app`, `layout-canvas`, `layout-header`, `layout-content`, `layout-workspace`, `layout-split` (`--primary`, `--secondary`, `--thirds`, `--quarters`) and `layout-metrics`.

Column count, gutters, page margins, container widths and breakpoints are tokens in [`packages/kit/lib/tokens.css`](../packages/kit/lib/tokens.css) (published as `agentic-ds-kit/tokens.css`): `--grid-columns` (12), `--grid-gutter-*`, `--grid-margin-*`, `--grid-width-*`, `--grid-breakpoint-*`.

A custom 12-column grid uses those tokens:

```css
.custom-grid {
  display: grid;
  grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr));
  gap: var(--grid-gutter-md);
  max-width: var(--grid-width-lg);
  padding-inline: var(--grid-margin-md);
}
```

If those classes and tokens cannot express the page, stop and propose a new layout class or token.

## Run the playground

Clone the catalog if you want to click every component and pattern. This is not required to use the npm package.

```bash
git clone git@github.com:borisj74/agentic-ds-kit.git
cd agentic-ds-kit
npm install
npm run dev
```

`npm run dev` builds the kit, then starts Next. Wait until the server is up, then open [http://127.0.0.1:43123](http://127.0.0.1:43123) (prefer `127.0.0.1` over `localhost` on machines that resolve `localhost` to IPv6).

| Route | What you get |
| --- | --- |
| `/` | Home page |
| `/patterns` | Patterns overview and live pattern screens (`/patterns/[slug]`) |
| `/screens` | Whole-page screens and per-screen pages (`/screens/[slug]`) |
| `/blocks` | Blocks gallery and per-block pages (`/blocks/[slug]`) |
| `/get-started` | Install, agent rules, MCP setup and installation details |
| `/mcp` | MCP setup and the tool list |
| `/foundations` | Token scales |
| `/components` | Gallery and per-component docs |

```bash
npm run build    # kit dist + playground production build
npm run lint
```

After editing `packages/kit/tokens/tokens.json`:

```bash
npm run generate:tokens
```

This repo is an npm workspace. The published package lives in `packages/kit`. The playground is not published.

## Cursor vs Claude Code

Same kit law, different filenames. In **this** repo they are git-tracked. In **your** app you copy them from the package (see [Agent files](#6-agent-files-so-cursor--claude-code-follow-the-kit)).

| Job | Cursor | Claude Code |
| --- | --- | --- |
| Always-on rules | `.cursor/rules/kit.mdc` | `CLAUDE.md` (imports `AGENTS.md`) |
| Compose a screen | `.cursor/skills/prototype-from-kit/` | `.claude/skills/prototype-from-kit/` |
| Catalog | `packages/kit/contracts/` + `packages/kit/ui/` in this repo, or `node_modules/agentic-ds-kit/contracts/` in an app | same files |

Claude Code reads `CLAUDE.md`, not `AGENTS.md`, unless `CLAUDE.md` imports it. This repo does: the first line of `CLAUDE.md` is `@AGENTS.md`. The Next.js block under it is generated by `next dev` — leave it.

claude.ai chat will not load these files unless the person is in a Claude Code / Cowork session on the project.

## Point an agent at the kit

Do not paste the rules into chat every session.

**In this repo:** keep `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/kit.mdc`, and both skill copies.

**In a product app:** copy those files from `node_modules/agentic-ds-kit/` as in step 6 above. Point contracts at `node_modules/agentic-ds-kit/contracts/index.compact.json`.

The rule is short on purpose:

1. Find your pieces in `contracts/index.compact.json`. Open it with your file-read tool, or search it for what you need. If the output is cut off, it isn't the whole list. Then read only the matching contract file(s).
2. If a contract exists, import the kit component from `agentic-ds-kit`. Never invent a local cousin.
3. Compose components freely; layout is the user's choice. Patterns in `contracts/patterns/` are examples to start from or ignore (`npx agentic-ds-kit add <id>` copies one). In a pattern contract, follow `must`; `defaults` are suggestions.
4. Layout accessibility: content in `<main>`, chrome in `header` / `nav` landmarks, navigation reachable on small screens.
5. If a component is missing from the index, stop and ask — do not add a one-off.
6. Semantic tokens only. No hex in components. No primitive `--color-*` ramps in component CSS.
7. One `appearance="solid"` `mode="primary"` Button per view.
8. Page layout uses the kit's layout classes and `--grid-*` tokens. See [Grid](#grid).

**Eval prompts** (also in the README) are the smoke test that a coworker’s agent is actually using the kit.

## Review

After an agent builds a screen, check it against the kit:

```bash
npx agentic-ds-kit review .
```

Pass a file or a folder. It reads `.tsx`, `.ts`, `.jsx`, `.js` and `.css` files (CSS modules too) and skips `node_modules`, `dist`, `.next` and token source files. Nothing is sent anywhere.

| Rule | Severity | What it finds |
| --- | --- | --- |
| `raw-value` | error | A hardcoded colour, spacing, radius or shadow in inline `style`, a `className` string or CSS, or a primitive `--color-*` ramp. The fix names the closest semantic token. Typography, motion and z-index are not checked yet. |
| `wrong-use` | error | A Button with `href`, `to` or `as="a"` (use Link); more than one solid primary Button in a file (a missing `appearance` or `mode` counts as solid and primary); an icon-only Button without an aria label. |
| `outside-kit` | error | Imports from other UI libraries (Radix, MUI, Chakra, shadcn and similar), or a local copy such as `components/ui/button`. |
| `rebuild` | warning | The file uses most of the parts of a kit organism or block without importing it. |
| `pattern-fits` | warning | The file looks like a kit pattern; the fix is `npx agentic-ds-kit add <id>`. |

Every finding has an `id`, `rule`, `severity`, `file`, `line`, `contractId`, `message` and `fix`. Add `--json` for the findings plus the error and warning counts. The command exits 1 when there is an error; warnings alone exit 0. A value the scanner cannot read for sure (an expression or a spread) is treated as unknown and never reported.

Agents can run the same check through the MCP tool `review_ui`, including on a draft that is not saved yet. Run review on what you changed and fix every error before you finish.

### Contract fit

Add `--score` for a 0–100 contract fit score: the share of UI elements that come from the kit, minus 5 for each error and 2 for each warning per 100 elements (anything with up to 100 elements counts as 100, so on one screen an error costs a full 5 points).

```bash
npx agentic-ds-kit review . --score
npx agentic-ds-kit review . --min 80
```

A UI element is an opening JSX tag. Kit components count as kit. The native tags `button`, `a`, `input`, `select`, `textarea`, `img`, `table` and `dialog` count as other. Layout and text tags, icons, Next.js tags and other components are not counted, and CSS files add findings but no elements. With no countable elements the share is 1, so a clean CSS file scores 100. When a path has 0 kit elements, the score adds a note to check that it is the folder with your UI.

```text
share = kitElements / (kitElements + otherElements), or 1 when there are no countable elements
scale = 100 / max(100, kitElements + otherElements)
value = max(0, min(100, round(100 * share - (5 * errors + 2 * warnings) * scale)))
```

`--json --score` adds `score: { value, kitElements, otherElements, errors, warnings, formula }`. `--min <n>` turns on the score and exits 1 when it is below `n`; errors still exit 1 as before. `review_ui` always includes `score`. See the [Contract fit](https://nistha.dev/contract-fit) page for a worked example.

To post the score on pull requests, copy the workflow template into your app:

```bash
mkdir -p .github/workflows
cp node_modules/agentic-ds-kit/templates/github/contract-fit.yml .github/workflows/
```

Set `REVIEW_PATH` in the file to your UI folder. On each pull request it keeps one comment up to date with the score, the error and warning counts and the top 10 findings. It only reports unless you set `MIN_SCORE`. On pull requests from forks GitHub does not let the job comment; the job still passes and the score is in the log.

## Live check

`review` reads source files. `inspect` reads the page your app actually renders and lists the kit pieces on it, grouped by level, with counts. It also checks the page landmarks.

Turn on inspect mode when you start the app:

```bash
NEXT_PUBLIC_NISTHA_INSPECT=1 npm run dev
```

In inspect mode every kit component writes `data-nistha="<contract id>"` on its root element, for example `data-nistha="button"`. A component built on another kit component writes both ids on the shared element (`data-nistha="tiltcard card"`). Nothing else in the markup changes, and with the variable unset the attribute is never written.

Production builds (`NODE_ENV=production`) never write it, even with `NEXT_PUBLIC_NISTHA_INSPECT=1`. To check a production build on purpose, set `NEXT_PUBLIC_NISTHA_INSPECT_FORCE=1` as well when you build it, and don't deploy that build. Next.js reads `NEXT_PUBLIC_*` at build time, so restart `next dev` or rebuild after you change either variable.

Then point `inspect` at a page:

```bash
npx agentic-ds-kit inspect http://localhost:3000
npx agentic-ds-kit inspect http://localhost:3000/settings --json
```

```text
http://localhost:3000 (server HTML)

14 kit pieces, 6 different.

block (1)
  AgentOverview  1

molecule (3)
  Card           3

atom (10)
  Button         6
  Badge          4

Landmarks: 1 <main>, 1 <h1>.
No landmark problems.
```

| Check | Severity | What it finds |
| --- | --- | --- |
| `no-main` | error | The page has no `<main>` (or `role="main"`). |
| `multiple-main` | error | The page has more than one `<main>`. |
| `no-h1` | error | The page has no `<h1>`. |

By default `inspect` fetches the HTML the server sends, with no browser, so parts that render only in the browser (an open Modal, a Toast) are not counted. `--browser` loads the page in Playwright and reads it after it hydrates. Playwright is not installed with the kit; add it with `npm i -D playwright` and `npx playwright install chromium`. Without it, `--browser` exits 2 and says so. You can also pass a saved `.html` file instead of a URL.

If the page has no markers, `inspect` says inspect mode may be off; that is not an error. Ids that are not in the installed kit's index are listed under "Not in this kit's index". `--json` prints the same data: `levels` (each with `level`, `count` and `pieces`), `unknown`, `landmarks`, `problems` and `errors`. The command exits 0 with no landmark errors, 1 with one or more, and 2 when it can't run (the app is not running, the file does not exist, or Playwright is missing for `--browser`).

Agents can run the same check through the MCP tool `inspect_ui`.

## MCP

The package includes a local MCP server so an agent can query the kit that is installed, instead of guessing from an older copy of the contracts. It is read-only and speaks stdio. Every answer is read from that install's `contracts/`, `tokens/tokens.json`, `tokens/usage.json`, pattern contracts, and `AGENTS.md`. The one tool that reads anything else is `inspect_ui`, which fetches the page URL you give it.

Cursor and Claude Code start the kit installed in your app with `node`, because `npx` can fetch a different version when it finds no local install. Run `npm install` before you start the server.

Apps made with `npx agentic-ds-kit init` already have both files below.

### Cursor

Create `.cursor/mcp.json` in the app:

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

Clients with Skills over MCP (MCP 2026-07-28, such as Claude Code) also get the `prototype-from-kit` skill from the server, read from the installed `skills/prototype-from-kit/SKILL.md`. Other clients see the same tools as before.

### Monorepos

If your package manager hoists the kit to the repo root, the app has no `node_modules/agentic-ds-kit` of its own. Point the path at the root copy: for an app in `apps/web`, use `${workspaceFolder}/../../node_modules/…` in Cursor and `${CLAUDE_PROJECT_DIR:-.}/../../node_modules/…` in Claude Code. If you open the repo root instead, put the config there and keep the path as shown.

### Tools

| Tool | Arguments | Returns |
| --- | --- | --- |
| `list_components` | `detail`, `kind` (`component`, `block`), `level` (`atom`, `molecule`, `organism`, `block`), `limit`, `offset`; all optional | Summary rows (id, name, kind for blocks and screens only, level, first sentence of the purpose) by default; `detail: "full"` adds the category and the whole purpose |
| `get_component` | `name` | Kind, level, props, variants, must and doNot rules, tokens used, an import line, and a usage example |
| `search_components` | `query` | Components whose name, purpose, or contract keywords match (rows include level) |
| `get_tokens` | `group` (`color`, `type`, `space`, `radius`, `grid`), `detail`, `limit`, `offset`; all optional | Name, group and value (dark too for color) by default; `detail: "full"` adds the usage note, useWhen and doNot |
| `list_patterns` | none | Level (`template`), description and `npx agentic-ds-kit add <id>` |
| `get_pattern` | `id` | Level (`template`), description, the add command, and the pattern's must and defaults |
| `get_rules` | none | `AGENTS.md`, including the page-layout grid rule |
| `review_ui` | `path`, or `code` and `filename` | The same findings, counts and contract fit `score` as `npx agentic-ds-kit review --score`. `code` with `filename` checks a draft that is not saved yet |
| `inspect_ui` | `url`, or `html` and `name` | The same result as `npx agentic-ds-kit inspect`: kit pieces on a rendered page by level, landmark counts and problems. `url` fetches the server HTML (no browser); `html` with `name` reads markup you already have |
| `questions` | options, `detail`, `limit`, `offset`; all optional | The same JSON as `npx agentic-ds-kit questions`; `detail: "summary"` keeps id, label and kind (no enums) |

`questions` options match the CLI: `only`, `group`, `overlay` (the object, not a file path), `none`, `useWhen`, `notWhen`, `askStyle`, `enums`.

Paged answers include `page: { offset, limit, total, next }`; pass `offset: page.next` for the next page. Answers are compact JSON.

The playground page with this setup is `/mcp`.

## Passing props through

Kit components are strict on look and accessibility and open on everything else. Every component takes, on top of its own props:

- **`ref`** — a plain prop (React 19, no `forwardRef`). On form controls it reaches the native element, so form libraries can register it; elsewhere it reaches the component's root.
- **`className`** — merged after the kit's classes, for the rare hook a tool needs on the root. For layout (width, margin, grid placement), put the kit piece in a wrapper element you own and style that. Never use `className` to restyle the component.
- **Any other HTML attribute** — `id`, `data-testid`, `aria-*` the kit does not manage, event handlers. These go to the same element as `ref`.

```tsx
const emailRef = useRef<HTMLInputElement>(null);

<div className="signup-card">
  <Card data-testid="signup">
    <Field label="Email" htmlFor="email">
      <Input id="email" ref={emailRef} data-testid="email" autoComplete="email" />
    </Field>
  </Card>
</div>
```

Where each one lands is in the contract's `passthrough` block, for example Input: `{ "root": "div", "ref": "input", "className": "root", "rest": "input" }`. The cases worth knowing:

- **Form controls** (Button, Input, Textarea, Checkbox, Switch, InputOTP): `ref` and attributes on the native element, `className` on the visual root.
- **Composite widgets:** Select, DatePicker and DropdownMenu put `ref` on the trigger button; ColorPicker on the hex input; FileUpload on the drop-zone button.
- **Overlays** (Modal, AlertDialog, Drawer, HelpPopover): everything goes on the dialog panel, not the portal or scrim. The ref is `null` while the overlay is closed. Tooltip keeps `className` on the trigger wrapper and puts `ref` and attributes on the tooltip bubble.
- **Charts** (BarChart, LineChart, PieChart): the `<figure>` wrapper, not the SVG.
- **Group roots** (RadioGroup, Slider, Field, FieldSet): the root, since there is no single native control.

The kit always wins on what it owns: `role`, the `aria-*` it manages, `data-state`, its own event handlers and its own props. When a kit prop has the same name as an HTML attribute with a different meaning, the kit prop is the one you get:

- `title` is heading text on Card, Section, PageHeader, Alert, Modal, Drawer, charts and others, not a tooltip.
- `onChange` on form controls passes the value, not the event. With react-hook-form, use `Controller`, or spread `register()` without its `onChange`.
- `size`, `value` / `defaultValue`, and `pattern` on InputOTP keep their kit meaning.
- `id` on Tag, Cell and HeaderCell names the inner checkbox; target the root with `data-*`.
- Navigation landmarks (Pagination, NavigationMenu, DocsNav, SideNav) accept your `aria-label` so several navs on one page can be told apart.

## Translate built-in labels

Some kit controls name themselves for screen readers: the X on Drawer, the arrows on Pagination and DatePicker, the remove button on Tag. These names are English by default. To translate or reword them, wrap your app (or one part of it) in `KitLabelsProvider` and pass only the keys you want to change:

```tsx
import { KitLabelsProvider } from "agentic-ds-kit";

<KitLabelsProvider
  labels={{
    close: "Schließen",
    previousPage: "Vorherige Seite",
    nextPage: "Nächste Seite",
    pageStatus: (page, count) => `Seite ${page} von ${count}`,
    remove: (name) => `${name} entfernen`,
  }}
>
  <App />
</KitLabelsProvider>
```

Keys you leave out stay English. Providers nest: an inner one changes only its own keys. The full list, with the English defaults, is the `KitLabels` type and `DEFAULT_KIT_LABELS`. A component's own `ariaLabel` prop still wins where it has one.

Breadcrumb and Field work without client JavaScript, so they take a prop instead: `<Breadcrumb ariaLabel="Fil d'Ariane" … />` and `<Field helpLabel="Aide" … />`.

## How the catalog works

Three groups in `contracts/index.json`:

| `group` | Meaning | Example |
| --- | --- | --- |
| `foundation` | Tokens | `packages/kit/tokens/tokens.json` |
| `component` | One UI piece and its props | `packages/kit/contracts/carousel.json` → `packages/kit/ui/Carousel/` |
| `pattern` | A screen that only composes components | `packages/kit/contracts/patterns/dashboard.json` → `packages/kit/patterns/DashboardPattern/` (copy-in) |

A **component** contract has `props`, `doNot`, tokens, a11y. A **pattern** contract has `role: "example"`, `contains` (which components), `must` (kit look and accessibility rules a copy keeps) and `defaults` (the example's suggested composition, each line changeable). Patterns are examples, not a field inside Button.

Every component and pattern contract also has a `level`, and its index row copies it: `atom`, `molecule`, `organism`, `block` (the `kind: "block"` contracts) or `template` (patterns). Tokens have no level. Agents use it to reuse the biggest piece that fits before building from smaller ones.

If the index has no match, the agent must ask. That is the product, not a gap in the docs.

## Add a component

Only when nothing in the index covers the UI. Do this in **this** repo, then publish a new kit version.

1. Add an entry to `packages/kit/contracts/index.json` (`group`: `component`).
2. Add `packages/kit/contracts/{id}.json` with intent, props, tokens, a11y, `doNot`, snippet.
3. Implement `packages/kit/ui/{Name}/` using semantic tokens only. Named exports. No local cousins.
4. Re-export from `packages/kit/src/index.ts` if the barrel does not pick it up.
5. Add playground docs under `app/components/` and a nav link if the gallery expects one.
6. Run the playground and click the new piece end to end.

Stop if you were about to add a one-off in `app/` instead of a contract.

## Add a pattern

Only when the screen is a repeated composition of existing components.

1. Add an entry to `packages/kit/contracts/index.json` (`group`: `pattern`).
2. Add `packages/kit/contracts/patterns/{id}.json` with `role: "example"`, `contains`, `must`, and `defaults`.
3. Implement the pattern in `packages/kit/patterns/{Name}Pattern/` from kit components only (imports `../../ui/X`), with demo data in a sibling `{id}-data.ts`. Set `"delivery": "copy-in"` and `"add"` in its index entry and contract. Do not re-export it (the package exports components only): `npm run build` copies it into `patterns-src/` for `npx agentic-ds-kit add`.
4. Render it in the docs app by relative import from `packages/kit/patterns/`, not from `agentic-ds-kit`.
5. Wire playground nav (`lib/playground-nav.ts`) and Agentix (`app/_components/DashboardDemo.tsx`) if it is a product screen.
6. Mention it in `packages/kit/skills/prototype-from-kit/SKILL.md` (and the Cursor/Claude copies).

## GitHub and remotes

Public clone: [https://github.com/borisj74/agentic-ds-kit](https://github.com/borisj74/agentic-ds-kit)

```bash
git clone git@github.com:borisj74/agentic-ds-kit.git
cd agentic-ds-kit
npm install
npm run dev
```

Coworkers do not need Cursor Origin. Cursor users and Claude Code users both get the agent files from git.

This workspace keeps **origin** on Cursor Origin as a private mirror. GitHub is the **github** remote.

Optional: deploy the playground (Vercel) so non-git people can browse.

Publish a new kit version (maintainers). Run this from the **repo root** (the Cursor terminal in this project is already there):

```bash
npm run bump:kit -- patch
npm run publish:kit
```

`bump:kit` writes `packages/kit/package.json` and rewrites the current-version pins in this file. Use `minor` or an exact version (`0.3.0`) instead of `patch` when that is the bump. Commit the bump, then run `publish:kit`. It syncs the pins again, refuses a dirty tree or an existing tag, publishes, then tags the commit `vX.Y.Z` and pushes the tag to the **github** remote (set `KIT_RELEASE_REMOTE` for another). Before committing the bump, run `npm run changelog`: it moves every `changes/*.md` entry (and anything left under `[Unreleased]`) under a new `## [X.Y.Z] - date` heading in `CHANGELOG.md` and deletes those files, so the release notes land in the bump commit. Pull requests add `changes/<branch-name>.md` and never edit `CHANGELOG.md` (see [changes/README.md](../changes/README.md)). Historical notes for **0.1.0** and **0.2.0** stay as written.

To turn the tag into a GitHub Release:

```bash
gh release create v0.20.0 -R borisj74/agentic-ds-kit --title "v0.20.0" --notes "See CHANGELOG.md"
```

If npm asks for 2FA:

```bash
npm run publish:kit -- --otp=123456
```

You must be logged in (`npm login`). Do not republish a version that already exists.
