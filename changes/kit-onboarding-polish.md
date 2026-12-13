### Added

- **OnboardingPattern `productName` and `logo`.** Pass your product name and app mark (in brand colour, decorative). The logo sits bare on the steps column when wide and in the AppHeader below md. Left out, the demo keeps Northwind with its letter mark.
- **SideNav `radius="lg"`** gives the rail radius-surface-lg corners, the same as the layout-shell--inset page panel beside it. md stays the default.

### Changed

- **OnboardingPattern's step starts at the top of the panel**, 96px down, instead of being centred, so the heading stays put between steps. The steps column now uses SideNav `radius="lg"` to match the panel's corners.

### Fixed

- **SideNav's brand header rule shows.** It used `--border-subtle`, the canvas colour, so it vanished on the card surface; it now uses `--line-default`.
- **Group labels in a non-flush sm ListView line up with their rows** (8px inline padding, like the rows, instead of 12px).
