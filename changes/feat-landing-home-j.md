### Changed

- **Docs home is the Nistha landing page.** `/` drops the docs sidebar for its own top bar: AppHeader with the wordmark, a pill NavigationMenu (How it works, Components, Patterns, Install) that marks the section you are reading, an icon-only light and dark switch and a GitHub button (the links move into a Drawer below the lg breakpoint). Every control and preview is a kit component; the page's CSS only places them. The page opens in the visitor's system light or dark mode, in the kit's Nistha theme, with sections 120px apart (less on phones). In order:
  - **Hero**: "A free design system your agent reads, then builds with", the agents it works with (Claude Code, Cursor, Codex), the `npx agentic-ds-kit init` command to copy and one Get started button.
  - **Library**: Components, Blocks, Screens and Patterns as kit line Tabs with their counts. The component previews (AgentPlan, ApprovalCard, ToolCallCard, RunCost, ContextWindow, InsightCard) play a short loop on their own, and each card opens its docs page.
  - **Start from a whole screen**: three agent cursors build the Agent chat workspace screen area by area, and Designers, Engineers and Product tabs replay the build their own way.
  - **"199 pieces, all free"**: the catalogue count, read from `contracts/index.json`, then two rows of live kit parts drifting in opposite directions (hover or focus pauses a row; arrow buttons step it).
  - **One token set, any brand**: one live PlanReview block that you can click through (edit steps, set autonomy, approve or reject, start over). Three swatches restyle it (Nistha, Ink, Teal). It plays a demo on its own while on screen, pauses on hover or focus, and stops when you take over.
  - **Copy a pattern in, then make it yours**: kit tabs pick a pattern and show its add command, the files it writes and the pattern running.
  - **Rules your agent can read**: five boxes on contracts, the MCP tools, patterns, review and themes.
  - **Questions**: a kit Accordion, with links to ask Claude, ChatGPT or Perplexity instead.
  - **Footer**: the wordmark and version, plus three link columns, one for AI readers.
- **Landing page motion.** The docs app (not the published package) uses GSAP 3.15.0 on `/` only, loaded with a dynamic import and timed with the kit motion tokens. Content is visible without JS. With prefers-reduced-motion everything shows without movement and the demos hold still.
- **Docs cards put their tag beside the name.** On the Screens, Blocks and Patterns lists and the landing library, a card's tag (such as Agents or New) sits on the same line as its name.
- **Removed** the old docs-home HomeScene and HomePatterns, which nothing imports any more.
- **Docs sidebar drops its Home link.** The Docs group starts at Start here; the nistha logo at the top still links to the landing page.
