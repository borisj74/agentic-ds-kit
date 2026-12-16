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

## 1. Component boards (paused)

Drawing component boards is paused. The Batch 1 boards on the Components page are drafts: leave them as they are, never delete them. The tooling that drew them (frame route, extractor, draw and sync scripts) lives on branch `paper-component-boards`, outside the main flow, until Boris restarts this work. `design-files.json` `draftBoards` lists what was drawn.

When it restarts, the rules from review still hold: boards come from the code, never from screenshots; edit existing nodes in place and only create a node that doesn't exist; single-line text and inline controls hug their content; values come from the CSS the component uses.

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
