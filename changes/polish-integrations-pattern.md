### Added

- **`integrations` pattern** (copy-in: `npx agentic-ds-kit add integrations`). Every integration on one page: a PageHeader with connected and available counts, API keys and Request integration over a kit IntegrationPicker in three columns. Connected tiles carry a sync Switch and a menu (Configure, Sync now, View sync log, Pause sync, Disconnect); available tiles carry Connect, which opens a Modal (account Select, entity access as a card RadioGroup with a selected count, permissions as Checkboxes with the required ones locked) before Continue to the provider. Configure opens a Drawer with Mapping (record and status mapping Tables with a Select per row), Sync rules and Activity tabs, Disconnect behind a danger AlertDialog, Cancel and Save mapping. SideNav when wide, the nav in a Drawer below 64rem. Northwind billing demo data; preview states: Default, Connecting, Configure, Needs attention, Empty search and Loading. `integration-settings` stays for one integration's settings page.
- **IntegrationPicker `columns`.** `3` keeps three columns on a wide page, then two under 64rem and one under 40rem of picker width. Default `"auto"` (unchanged).
- **IntegrationPicker `hideHeader`.** Hides the title and connected note visually for a page whose PageHeader already names it; the title still names the section.
- **IntegrationPicker `onPausedChange`.** Connected tiles show a Switch named "Sync <name>" in place of Manage, and the word reads Paused while sync is off (item `paused`).
- **IntegrationPicker `tileMenu` and `onTileAction`.** An icon-only overflow DropdownMenu at the end of a tile's head, named "<name> actions".
- **IntegrationPicker item `status: "attention"`, `meta` and `tag`.** Attention counts as connected and reads Needs attention in the warning tone; `meta` is muted text after the status word (Synced 4m ago, Used by 1.4k teams); `tag` is one neutral Badge such as Popular.
- **Drawer `fullScreenBelow`.** Opt-in `"sm"` or `"md"`: below that grid breakpoint a left or right Drawer fills the screen instead of becoming the bottom sheet. Default off.

### Fixed

- **IntegrationPicker category labels wrap on narrow screens.** In a narrow picker the category track shrank to the row, so labels like "Connected 6" broke onto two lines. The track now keeps its natural width and the row scrolls sideways, as it was meant to.
