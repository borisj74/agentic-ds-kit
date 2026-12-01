### Changed

- **Screens use the SideNav `rail-subnav` nav.** Every kit screen's app nav is now a fixed icon rail with the logo mark, Quick actions and the rows; a group (e.g. Agents, Settings) fills the sub-nav column with its rows. Below the breakpoint the Drawer still shows one expanded column, with the workspace switcher.
- **Screens and the app-shell pattern put the signed-in user in a DropdownMenu.** On the rail it is the round avatar trigger; when the nav is open or in the Drawer it is the full account card. The panel shows the name and email or role at the top and Sign out as the footer button. In the app-shell pattern, an `account.menu` item with id `sign-out` moves to the footer. On the screens Sign out is a sample and only closes the menu.
- **App-shell pattern: a `rail-subnav` nav shows the brand mark on the rail.** The workspace switcher moves into the Drawer only.
