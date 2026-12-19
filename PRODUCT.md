# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Product teams that build UI with coding agents (Claude Code, Cursor, Codex). Three roles, one kit:

- **Designers** set the rules (tokens, themes, components) and want agents to follow them instead of drifting.
- **Engineers** install the package, import screens and components, pass their data, and gate agent output before it ships.
- **Product managers** describe a screen in plain words and get a real, working screen without waiting for a sprint.

In every case the agent is the one doing the building; the person directs and reviews.

## Product Purpose

Nistha (npm: `agentic-ds-kit`) is a code-only design system for coding agents and product UI: contracts, tokens, React components, blocks, patterns and whole screens, plus a CLI and a local MCP server. Nistha means steadfast, steady practice.

Success: an agent asked for a screen picks the biggest kit piece that fits, imports it from the package with the props and tokens its contract gives, and passes review. It never invents a local cousin; if nothing fits, it stops and asks.

The docs site in this repo (the playground) is the public face: it consumes the package and shows every piece.

## Positioning

- **Contracts for agents.** Every piece has a contract (`contracts/index.json`, then one file per piece) that the agent reads before writing UI, so it imports instead of rebuilding.
- **Whole screens.** Agents start from finished screens and patterns, not atoms. Build order: screen, pattern, block, organism, molecule, atom.
- **Review gate.** `npx agentic-ds-kit review` (and `--score`) checks agent output against the kit rules before it ships.
- **Free, MIT.** Every component, block, pattern, screen and token is MIT licensed. No account, no email, no paid tier.

## Operating Context

- Install: `npx agentic-ds-kit init my-app`, then open the app in Claude Code or Cursor and ask for a screen.
- The app's `AGENTS.md` holds the kit rules; the MCP server exposes the catalog, `review_ui` and `inspect_ui`.
- `npx agentic-ds-kit questions` generates the option list a model uses to pick a kit view.
- Themes are presets in `lib/theme-playground.ts` (Nistha, Ink, Blue, Teal, Violet, Rose, Amber, Indigo, Forest); the theme studio lives at `/theme`.
- Paper mirrors the design system; code is the master copy.

## Capabilities and Constraints

- Contracts are the source of truth. No new contract fields; compose from kit components and tokens; if something is missing, stop and ask.
- Semantic tokens only (no hex, no primitive ramps in components). 4px grid for spacing and radius. Layout uses the kit layout classes and `--grid-*` tokens.
- One solid primary Button per view. Lucide icons at stroke 2.
- The docs site itself uses only kit components and semantic tokens; landing-only overrides go through `data-nistha` hooks in CSS modules.
- No new runtime dependencies.
- Known kit gap: in comfy density the SideNav collapsed rail clips its icons (Violet, Rose presets).

## Brand Commitments

- Name: Nistha. Package: `agentic-ds-kit`. Docs: https://agentic-ds-kit.vercel.app.
- Wording and design are our own. Never copy Affect UI, onsystem or @shadcn/lint.
- Short strings (headlines, subheads, labels, buttons) end without a period.

## Evidence on Hand

- Live counts of components, blocks, patterns and screens from `lib/home-counts.ts`. Never type these numbers by hand.
- Real kit screens rendered through `/frame/screens/<slug>` (e.g. AgentChatWorkspaceScreen).
- MIT license (`LICENSE`), public GitHub repo, npm package.
- **Absent, never invent:** customer logos, testimonials, user or download numbers, case studies, benchmarks.

## Product Principles

1. Code is the contract. What ships in the package is the truth; docs, Paper and marketing follow it.
2. Biggest piece first. Show and recommend screens before parts.
3. Stop and ask beats a one-off. Gaps become questions, not local cousins.
4. Show the real thing. Demos render actual kit components with plausible data, not drawings of them.
5. Free means free. No gates, no upsell.

## Accessibility & Inclusion

WCAG 2.2 AA: text contrast, visible keyboard focus, full keyboard access, landmarks (`main`, `header`, `nav`), navigation reachable on small screens, and a reduced-motion fallback for every animation.
