---
name: sync-tokens
description: Use in the same turn as any change to the kit's semantic or theme tokens (packages/kit/tokens/tokens.json, tokens.css). Writes the same tokens into the Paper design system file, then runs the drift check. Tokens are never edited in Paper.
---

# Sync tokens to Paper

Code is the master copy. Paper mirrors it. Run this in the same turn as the token change, never later.

## When

- `packages/kit/tokens/tokens.json` or `packages/kit/lib/tokens.css` changed (after `npm run generate:tokens`).
- `npm test` fails on `check:paper-tokens --offline` ("not synced to Paper").
- Boris asks for a sync or a drift report.

## Steps

1. Make sure the Paper desktop app is open and signed in. The scripts start `~/.paper/bin/paper mcp` (or `$PAPER_BIN`).
2. `npm run sync:paper-tokens -- --dry-run` to see what will be created and updated. Read the list.
3. `npm run sync:paper-tokens` to write. It creates missing tokens, updates changed ones, and saves `design/paper-tokens.snapshot.json`.
4. `npm run check:paper-tokens`. It must end with no ✗ lines. Lines starting with `!` are known gaps (see `design-files.json` `tokens.knownGaps`): report them, don't fail on them.
5. Commit the snapshot with the token change.
6. Tell Boris what changed in Paper (counts and names), and paste any ✗ or `!` lines.

## Rules

- Never edit a token in Paper by hand. If Paper differs from the repo, the repo wins: re-sync, don't change code to match Paper.
- A mismatch you can't explain gets reported, never silently "fixed" in code.
- Paper-only tokens are listed, not deleted. Deleting needs Boris's explicit yes, then `npm run sync:paper-tokens -- --prune`.
- `--snapshot-only` rewrites the snapshot without touching Paper. Use it only when Boris says Paper is already in sync, never to make CI pass.
- File ids come from `design-files.json` only. Don't paste ids anywhere else.

## What syncs

- Semantic tokens from `:root` (colour, font family, size, weight, line height, tracking, spacing, radius, container, opacity, breakpoint). Paper holds all of these as typed tokens.
- Dark values as `--dark-<name>`, only where dark differs from light. Paper has no modes.
- A token that is just `var(--other)` stays an alias. Everything else is a plain value: `color-mix()` becomes hex, a font stack becomes its first family, rem becomes px.
- Not synced: primitive ramps (`--color-*`), colour themes (`[data-color]`), media-query overrides, and types Paper lacks (shadows, motion, border widths, z-index, icon stroke, layout fractions). The snapshot lists them under `excluded`.

## Type

Type tokens sync as tokens. The Type specimen board (`design-files.json` `typeSpecimen`) has one text node per `--type-size-*` token, named like the token without the dashes (`type-size-body`). The live check reads its computed styles, so type that renders wrong fails like colour drift. Known gap: `--font-weight-heading: 550` (Paper's Geist has fixed weights). The code value stays.

## Where it runs

- `check:paper-tokens` (live) needs the Paper app: local only.
- `check:paper-tokens -- --offline` and `check:paper-boards` need nothing: they run in `npm test` and CI.
