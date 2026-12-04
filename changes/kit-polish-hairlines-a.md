### Fixed

- **Row hairlines now draw in ActivityFeed, KnowledgeSources and TerminalStream.** These rules set the colour to `--border-divider`, which is a width token, so the line never showed. They now use the `--border-divider` width with `--border-faint`, like every other row line in the kit.
- **ChangeReview, PlanReview and the KnowledgeSources Add row drop their dead footer rule.** The rule never drew, and footers in agent cards have no divider, so nothing looks different.

### Changed

- **Agent cards use semantic border tokens.** Borders in 23 agent and run components now use `--border-faint` and `--border-strong` instead of the primitive `--line-default`, `--line-strong` and `--line`. Both resolve to the same colour in every theme, so nothing looks different, but a theme that sets `--border-faint` now reaches them. Card's frame border width is now `--border-surface` instead of a raw `1px`.
