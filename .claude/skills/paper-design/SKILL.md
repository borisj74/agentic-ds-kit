---
name: paper-design
description: Use for any Paper work on Nistha. Exploring new screens on the Playground from real kit boards, drawing or redrawing component boards from code, and promoting a Paper screen into a code plan. Paper ids live in design-files.json.
---

# Paper design for Nistha

Code is the master copy. The Paper design system file mirrors tokens and components from the repo. Explorations happen in Paper and come back to code through a normal Step 1 plan.

Read `design-files.json` first: it has the file and page ids. Load the Paper guide once (`get_guide({ topic: "paper-mcp-instructions" })`).

## Pages in the design system file

Foundations, Components, Blocks, Patterns, Screens (all mirrored from code), Playground (explorations), Archive. Order follows the docs routes: `FOUNDATION_ITEMS`, `COMPONENT_GROUPS`, the blocks list and `PATTERN_ITEMS` in `lib/playground-nav.ts`. One row per component, 80px between boards.

## Never

- Never delete a board, section, page or file without Boris's explicit yes. Losing work moves to Archive.
- Never edit tokens or component boards in Paper by hand. Redraw from code.
- Never fix code to match Paper without a plan and Boris's yes. A mismatch gets reported.

## 1. Draw or redraw component boards (code to Paper)

Boards come from the code, never from screenshots. Board names and states come from the contract through `lib/paper-boards.ts`.

1. The component must have a spec in `PAPER_SPECIMENS` (`lib/paper-boards.ts`) and a render in `app/_components/paper/specimens.tsx`. Adding one is a code change: ask first if it needs new props.
2. Start the docs app. `/frame/components/<id>` shows the light boards and the Sizes board, `/frame/components/<id>?mode=dark` the Dark boards. Dark gets its own page because aliases declared on `:root` (like `--primary`) only take their dark value when the root itself is dark. Each `section[data-paper-board]` is one board, named like the contract (`Button · Solid · Primary · Disabled`, `Button · Solid · Primary · Dark`, `Button · Sizes`).
3. Run `npm run paper:draw-boards -- <id>`. It waits on 127.0.0.1:43199. In both pages run `await window.__paperBoards.post()`. Each board arrives as Paper-ready HTML (inline styles, values as `var(--token)` from the CSS the component actually uses, hover and focus from its own `:hover` / `:focus-visible` rules).
4. The script draws them on the Components page: a label board, then one row per variant (its states, then its Dark board), then Sizes. Blocks stack in drawing order; each block's slot is kept in `design-files.json` `boards.<id>.block`. A redraw needs `--archive-old`, which moves the old boards to the Archive page first.
5. Anything in `untokened` (a shadow, a value with no token) gets listed to Boris. Don't invent a token for it.
6. Screenshot a few boards (a light state, the Dark board, Sizes) and compare them with the frame pages.
7. `npm run check:paper-boards -- --update <id> --boards <count>` and commit `design-files.json`.

When a component, its contract or its spec changes, update its boards in the same turn. `npm test` fails (`check:paper-boards`) until the hash is refreshed.

Update in place, never redraw: `npm run paper:sync-boards -- <id>` takes the same two posts and sets every existing node's styles to what the code renders now, keeping node ids. It never creates or deletes. A board whose structure changed (a child added or removed in code) is listed and left alone for Boris's call; only a board that doesn't exist yet is created, with `paper:draw-boards`.

Board rules the extractor applies: single-line text and inline controls (Badge, Button) hug their content with no fixed width and no wrapping; a height the CSS sets with a token keeps the token; values come from the CSS the component uses (padding, gap, type), never rounded or guessed.

Patterns and screens use the existing frame routes: `/frame/patterns/<slug>` and `/frame/screens/<slug>?mode=light|dark&state=<state>`, at 1440 and 390.

## 2. Explore new screens (Playground)

- Compose only by copying boards from the design system file (`duplicate_nodes`, or `<x-paper-clone node-id="…">` in `write_html`). No invented components, no raw hex, no off-grid spacing: tokens only, 4px grid.
- Work in a lettered section on the Playground page: `A · <screen>`, `B · <screen>`. Name boards `<Screen> · <width> · <Light|Dark> · <State>`.
- Give 3 directions side by side and stop for Boris's pick. Then 3 more from the chosen one. Losing directions move to the Archive page, never deleted.
- Design at 1440 and 390, light and dark. Exactly one solid primary Button per view.
- Kit gaps worth keeping (from explorations or review comments) are also listed in `design-files.json` `kitGaps`, with the idea, what the code does today and where it came from. They stay there, unplanned, until Boris asks for a plan.
- Anything the kit can't express goes in a "Kit gaps" note board next to the section (a short list: what's missing, which component or token it would touch). Don't draw it as a new component.
- Before showing Boris: `find_nodes` on the section for raw colours (any colour not bound to a token) and for gap or padding values off the 4px grid. Fix or list them.

## 3. Promote a screen (Paper to code)

When Boris likes a screen:

1. Read it with `get_jsx` and `get_computed_styles` (never from screenshots), plus its Kit gaps note.
2. Map every node to a kit component or block. Use `npx agentic-ds-kit questions` and `packages/kit/contracts/index.json` to pick.
3. Write a normal Step 1 plan: a new screen contract in `packages/kit/contracts/screens/`, the components it composes, and every new component, prop, token or KitLabels key as a numbered question for Boris's yes. Stop.
4. After the yes, build it in code from the Paper board, through the usual PR rules in `AGENTS.md`.
5. When it ships, redraw the board on the Screens page from `/frame/screens/<slug>` so Paper matches what shipped. Move the Playground version to Archive.
