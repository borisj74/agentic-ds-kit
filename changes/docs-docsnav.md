### Added

- **DocsNav `footerLinks`.** An optional list of links under a hairline at the bottom of the nav (repo, package, changes), drawn with kit Link. External ones open a new tab with the external icon and "(opens in a new tab)" for screen readers. Leave it out and the nav renders exactly as before.
- **DocsNav motion.** Links and group headers fade their hover colour on the interaction timing; rows keep their size and place when pressed. Groups fade as they open and close, but not on first load, so groups restored from the last visit don't slide shut after the page appears. The current-page pill slides vertically to the new page; on first load it sits in place, and before scripts run the active link keeps its own fill. Under reduced motion the pill glide and group height and fade settle at once.

### Changed

- **AppNav is now DocsNav.** Same props and defaults, including `openGroups` and `onOpenGroupsChange`. Its contract is `contracts/docsnav.json`, and it now says plainly that it is the docs and catalog nav only: text-only rows, no icons, rail, badges or account card. Product chrome is SideNav. Other contracts that pointed to AppNav now say SideNav for product navigation and DocsNav for docs and catalogs.
- **DocsNav variables are `--docsnav-*`.** The old `--appnav-*` names still apply as a fallback.

### Deprecated

- **`AppNav` and the `AppNav*` types.** They are aliases of `DocsNav` and render the same output; switch imports to `DocsNav`. The `--appnav-*` variables are deprecated too.
