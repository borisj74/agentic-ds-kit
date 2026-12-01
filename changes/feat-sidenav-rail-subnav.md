### Added

- **SideNav `variant="rail-subnav"` with `SideNav.SubNav`.** A fixed icon rail plus a second column that lists the picked parent's rows, named by its caption. The parent holding the current page fills it first; Right moves into the column and Left comes back. Inside a Drawer it is one expanded column. app-shell passes `nav.variant` through.
- **SideNav account `presence`** (`online`, `away`, `offline`) on `account` and `SideNav.Account`, plus app-shell `account.presence`. It shows kit Avatar's corner mark, and the word joins the name for screen readers and the rail tooltip.

### Changed

- **SideNav's current row is neutral grey.** `--sidenav-item-active-background` now defaults to `bg-tray` and `--sidenav-item-active-text` to `text-primary`. The icon stays brand and hover stays `surface-muted`. Set the two variables to get the brand tint back.
- **SideNav text badges render as a kit Badge** (soft, neutral, sm), e.g. `badge: "Online"`. Digits still render as a Count.
- **SideNav's closed rail is tighter.** A Slot that is not `keepOnRail` (such as `beforeGroups` or `afterGroups`) now collapses to no height instead of leaving a blank gap. Group captions turn into a thin divider with a small fixed gap.
- **Progress ring and half-ring percent labels use the UI font** (`font-sans`, tabular figures). Bar overlay and end values stay mono.
- **SideNav's brand title is smaller** (`type-size-ui-lg`), the same size app-shell gives AppHeader's title.

### Fixed

- **A preset SideNav parent now knows when it holds the current page.** On the closed rail it takes the active chip, as compose-part navs already did.
