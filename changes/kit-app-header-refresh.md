### Added

- **AppHeader site header.** NavigationMenu may now sit in `AppHeader.Brand`, right after the title (or after the logo when there is no title), with text Buttons such as Log in and one Sign up in `AppHeader.Actions`. In a header with no SideNav, a ghost Menu Button may sit last in Actions and open a Drawer from the top that lists the links with DocsNav. The AppHeader page's first preview shows this composition on desktop and mobile.
- **Two AppHeader variables.** `--appheader-max-width` centres the bar's content (default none; background and border stay full-bleed). `--appheader-padding-inline-start` pads before the brand (default 0, so the mark stays on the SideNav rail axis), capped at `space-4` below 38rem.

### Changed

- **AppHeader is taller: 72px when wide, and a 64px brand row in narrow containers.** `--appheader-height` now sets the brand row's height. When wide, that row is the whole bar. Below 38rem, a stacked search or center part gets its own row under the brand row, so the brand row stays 64px. Set `--appheader-height` to go back to the old 56px (`calc(var(--space-10) + var(--space-2) + var(--space-2))`).
- **AppHeader spacing with site nav and text Buttons.** A NavigationMenu in Brand sits `space-5` from the title. Text Buttons in Actions sit `space-3` apart; icon buttons keep `space-1`.
