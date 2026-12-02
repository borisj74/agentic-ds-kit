### Changed

- **Screens use the SideNav `rail-subnav` nav.** Every kit screen's app nav is now a fixed icon rail with the logo mark, Quick actions and the rows; a group (e.g. Agents, Settings) fills the sub-nav column with its rows. Below the breakpoint the Drawer still shows one expanded column, with the workspace switcher.
- **Screens and the app-shell pattern put the signed-in user in a DropdownMenu.** On the rail it is the round avatar trigger; when the nav is open or in the Drawer it is the full account card. The panel shows the name and email or role at the top and Sign out as the footer button. In the app-shell pattern, an `account.menu` item with id `sign-out` moves to the footer. On the screens Sign out is a sample and only closes the menu.
- **Screens' account menu is a profile menu.** The trigger shows the user's photo (`user.src`) with an online presence mark. The menu lists View profile, Account settings and Documentation, a Switch account group with the signed-in account selected and a sample second account, Add account, and Sign out in the footer. Only Account settings navigates (to a Settings row, where the screen has one); the rest are samples that close the menu.
- **App-shell pattern: a `rail-subnav` nav shows the brand mark on the rail.** The workspace switcher moves into the Drawer only.

### Fixed

- **SideNav `rail-subnav`: the line between the rail and the sub-nav column shows.** It now uses `--border-faint`; `--border-subtle` matched the canvas, so the line could not be seen.
