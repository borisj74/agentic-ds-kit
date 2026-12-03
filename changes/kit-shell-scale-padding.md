### Added

- **`SideNav.Brand` takes `markSurface`** (`"brand" | "none"`, default `"brand"`; the `SideNav` preset passes it through). `"none"` puts the logo bare on the rail surface in brand colour, with no tile behind it. Pass a logo element in brand colour. `"brand"` keeps the filled brand tile for a letter, a Lucide name or an on-brand logo. Existing users don't change. The SideNav docs show both under Variants, "Mark surface".

### Changed

- **Screens open with a closed icon rail you can expand.** The shared screen nav is now a single kit SideNav that starts closed, with each row named in a Tooltip. A Toggle in its header expands it ("Expand sidebar" / "Collapse sidebar", with `aria-expanded`). Open or closed is remembered for the browser session, under the same key as AppShellPattern's rail. Billing-style parent rows are disclosures, shown as a flyout on the closed rail, instead of a sub-nav column.
- **Agent activity and Agent permissions are one centred column.** Their pages use `layout-container-md` inside `layout-content`, with the layout's own page padding and gap instead of their own (`--layout-margin-md`, `--space-gap-lg`). Integrations and Run detail drop their copies of the same padding and use the layout defaults.
- **`layout-shell--inset` spaces the rail and the page evenly.** The shell is padded `--space-inset-md` on every side, including the start edge, where the rail used to sit flush. `layout-app` inside it has a `--space-inset-md` gap between the rail and the page panel. This replaces the old `--space-2` padding on three sides, and the narrow `margin-inline-start` is gone. The spacing matches the SideNav preview.
- **Rails on an inset shell have rounded corners.** AppShellPattern's rail (`layout="inset"`), the screens' shared nav, and the Settings and Onboarding rails use SideNav `radius="md"`. Flat AppShellPattern keeps `radius="none"`, and Onboarding drops its own rail start padding.
- **One surface on settings pages.** Settings preferences (screen) and the Settings pattern's General tab no longer wrap the whole form in a Card inside the inset shell's card. The form's FieldSets sit directly on the page.
- **Screens and AppShellPattern show the bare logo, open and closed.** The screens' nav uses the Northwind logo in brand colour with `markSurface="none"`. AppShellPattern with a workspace shows the workspace logo on the closed rail in place of the faded switcher. It is the button that reopens the nav ("Expand sidebar", with `aria-expanded` and `aria-controls`), and the Toggle hides as on the screens. The SideNav docs' main preview uses the same bare logo.

### Fixed

- **Rails on an inset shell are white again.** `layout-shell--inset` no longer sets `--sidenav-background: transparent`, so the rail keeps SideNav's own `--surface-card` panel with its border and `--radius-surface-md`, as in the SideNav preview. The header divider now shows on it.
- **AppShellPattern's workspace mark lines up with the nav icons.** The workspace switcher in the expanded rail starts on the same axis as the row icons, set from `--sidenav-item-padding`, `--space-3` and `--border-control`.
- **`layout-split--primary` and `--secondary` can no longer overflow.** Their columns are `minmax(0, 2fr) minmax(0, 1fr)` and `minmax(0, 1fr) minmax(0, 2fr)`, so long content wraps instead of pushing the page sideways.
