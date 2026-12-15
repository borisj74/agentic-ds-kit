### Changed

- **AppHeader is taller: 72px when wide, and a 64px brand row in narrow containers.** `--appheader-height` now sets the brand row's height. When wide, that row is the whole bar. Below 38rem, a stacked search or center part gets its own row under the brand row, so the brand row stays 64px. Set `--appheader-height` to go back to the old 56px (`calc(var(--space-10) + var(--space-2) + var(--space-2))`).
