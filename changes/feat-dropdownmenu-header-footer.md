### Added

- **DropdownMenu `header`.** Context at the top of the panel: kit Avatar, name, secondary line and an optional Badge (e.g. a plan). Leave out the avatar for a text-only plan line. It sits outside the menu list and the menu is described by it.
- **DropdownMenu `footer`.** A full-width Button item (e.g. Sign out), last in arrow order, and an optional quiet meta line (e.g. a version).
- **DropdownMenu switch items.** `switch: true` on an item shows a kit Switch; the item is a `menuitemcheckbox` with `aria-checked` from `selected`.
- **DropdownMenu avatar and account triggers.** `triggerStyle="avatar"` (a round Avatar button) and `triggerStyle="account"` (a full-width card with name, secondary line and a chevron), both fed by `triggerAccount` and aligned to the end by default.

### Changed

- **DropdownMenu checkbox and switch items keep the menu open.** Choosing one toggles it in place, whatever `closeOnSelect` says. Action and radio items still close the menu.
- **DropdownMenu danger items ask for an icon.** A dev warning names a `danger` item without an icon, so the tone is never shown by colour alone.
- **DropdownMenu looks quieter.** Shortcut chips use muted text, and a group heading right after a divider sits closer to it.
