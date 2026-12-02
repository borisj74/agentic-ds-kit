### Added

- **RadioGroup cards can lead with an avatar or an icon.** In `layout="card"`, `options[].avatar` (`{ src?, initials?, shape? }`) shows a kit Avatar (sm at sm and md, md at lg) and `options[].icon` shows a Lucide icon. Avatar wins when both are set. Use `shape: "square"` with `src` for a payment or brand mark. Both are decorative. The list layout ignores them.

### Changed

- **RadioGroup card focus ring covers the whole card.** Keyboard focus now draws the kit canvas-plus-ring around the card, the same as TileGroup, instead of around the small circle.
- **RadioGroup card options are named by their label only.** The badge and description now join each radio's `aria-describedby` instead of its accessible name, so screen readers say the label first and the details after it.
