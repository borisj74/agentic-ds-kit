### Added

- **Drawer `flushBelow` and `header` (opt-in).** `flushBelow="sm" | "md"` makes a left or right Drawer sit flush on its edge at full height below that breakpoint: it keeps its size width, is rounded only on the open side and has a tight body, and it never turns into the bottom sheet. `header` puts a node, such as a workspace switcher, in the header in place of the title, beside Close. The title stays the dialog's accessible name. Existing Drawers look the same as before.

### Changed

- **SideNav rows are 32px with 14px labels.** Open rows used to be 40px with 16px labels, louder than the pages they frame. They are now as tall as the 32px closed-rail chip. `--sidenav-item-padding` still sets both.
- **SideNav counts are plain.** A digit badge now shows as 12px mono digits in a fixed slot at the end of the row, so counts line up down the nav, instead of a kit Count pill. Above 99 it reads 99+. Text badges keep the kit Badge.
- **app-shell is quieter.** In the inset layout, the page card uses the rail's 12px radius. On narrow screens the page runs edge to edge under the top bar. The active nav row uses the brand subtle fill. Quick actions is 32px tall. The narrow top bar shows a workspace logo without a filled tile. The nav Drawer is a flush 20rem sheet with the workspace switcher as its header, so the brand no longer appears twice. Run `npx agentic-ds-kit add app-shell` again to pick this up in your copy.
- **The Search menu (Command in a Modal) is tidier.** The key footer sits 12px above the bottom edge instead of a card inset plus a gap. Rows round to 6px and the active row uses the neutral Tag fill (`surface-muted`). Inline Command is unchanged.
- **Kbd and menu shortcut chips match Tag.** Kbd (md and sm) and the shortcut chips in DropdownMenu and Command now share Tag's chip: `border-faint`, 4px corners (`radius-sm`) and the `surface-muted` fill. Kbd md used to have a strong border and a 2px corner, and the menu chips had a card fill.
- **Badge corners are 4px.** Badge moves from `radius-control-sm` (2px) to `radius-sm` (4px), so Badge, Tag and Kbd share one corner. Inside a Link chip a leading Badge stays a pill.
