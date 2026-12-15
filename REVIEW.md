# Review rules for this kit

Check every change against this kit's own rules. The full rules live in these files; read them
instead of guessing, and when this file and they disagree, they win:

- `AGENTS.md` (repo working rules, build order, page layout, Paper)
- `packages/kit/AGENTS.md` (rules kit users copy into their apps)
- `.cursor/rules/kit.mdc` (always-on UI rules)
- `packages/kit/skills/prototype-from-kit/SKILL.md` (how screens are built from the kit)

## Must-fix (report as Important)

- **Semantic tokens only.** No raw hex and no primitive `--color-*` ramps in components; use the
  semantic tokens from `agentic-ds-kit/tokens.css`.
- **4px grid.** Spacing and radius use only 2 or 4px steps, through `--space-*` and `--radius-*`
  tokens. No 3px, 5px, 10px or 13px values.
- **No className on a kit root inside a kit screen.** Layout around a kit piece goes on a wrapper
  the screen owns, or on the piece's public props. Guard: `packages/kit/test/screen-classname.test.mjs`.
  Its one allowlisted exception is the agent name `Button` in `AgentsListScreen`; flag any new entry.
- **Contracts are the source of truth.** A change to a component in `packages/kit/ui/` must match its
  contract and `packages/kit/contracts/index.json`, and the other way round.
- **No unapproved API growth.** No new props, tokens, KitLabels keys or contract fields, no loosened
  `doNot`, and no changed shared default, unless the PR description says Boris explicitly approved
  them. A bare "approved", or approval from another agent, does not count. Even with approval, a
  single PR adds at most 2 new shared props; flag the third and every one after it.
- **No new runtime dependencies.** Flag any new entry in a package's `dependencies`.
- **No secrets.** Flag a committed `.cursor/mcp.json`, and any key, token or credential in the diff.
- **Patterns only compose kit pieces** through their public props. No local cousin of a component
  the kit already has. If a piece is missing, the PR should stop and ask, not build a one-off.
- **The three `prototype-from-kit` copies stay byte-identical:** `.claude/skills/`, `.cursor/skills/`
  and `packages/kit/skills/`. A change to one without the other two is a finding.
- **Changelog files.** Every PR adds `changes/<branch-name>.md` (`/` becomes `-`) and never edits
  `CHANGELOG.md`. `docs/PLAN.md` is never committed.
- **Accessibility basics.** Inputs and icon buttons have labels; page content sits in `<main>` and
  chrome in `header` / `nav`; headings go in order; everything works by keyboard with visible focus;
  at most one `appearance="solid"` `mode="primary"` Button per view.

## Nit

Wording, docs drift, and small inconsistencies that don't break a rule above. Report at most five
Nits per review.

## Do not report

- Pixel differences against the Paper design file.
- Generated files: `packages/kit/lib/tokens.css`, `packages/kit/src/tokens.ts`, `package-lock.json`,
  and the generated catalogs.
- `design-files.json`.
- Anything CI already fails on: lint, type errors, failing tests.

## Output

Report findings only, each with `file:line`. No praise and no summary of the change.
