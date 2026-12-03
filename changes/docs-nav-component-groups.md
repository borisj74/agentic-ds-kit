### Added

- **DocsNav headers take an optional decorative icon and count.** `DocsNavGroup.icon` and `DocsNavItem.icon` (Lucide name or component) show an aria-hidden icon at `--icon-size-sm` left of a group or subgroup label, muted until the group holds the active page. `DocsNavItem.count` shows a muted number after a subgroup label. Leaf links stay text-only, and nothing changes when the props are left out.

### Changed

- **Docs sidebar: components are grouped again.** Components lists Overview, then AI, SaaS, Motion, Forms, Data display, Overlays, Navigation, Feedback and Charts, each with its icon and component count, A–Z inside each. Every top-level section has an icon too. Prev / next on component pages follows the same order.
